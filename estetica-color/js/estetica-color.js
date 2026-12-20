/* ==========================================================================
   PLANTILLA «COLOR» — lo propio de esta plantilla (lo común está en
   movimiento.js y piezas.js, que se cargan antes):
     [data-pestanas]   pestañas de la carta (sin JavaScript se ven todas las
                       categorías, una debajo de otra)
     [data-colores]    muestras de esmalte: al tocar una, la foto se tiñe
     [data-tesela]     teselas de la portada: entran escalando en la carga
     [data-cascada]    teselas que entran escalando al llegar con el scroll
   ========================================================================== */
(function () {
  'use strict';
  var lista = function (nodos) { return Array.prototype.slice.call(nodos); };

  /* ---------- Pestañas de la carta (patrón ARIA tablist) ---------- */
  function pestanas() {
    var barra = document.querySelector('[data-pestanas]');
    var caja = document.querySelector('[data-pestanas-caja]');
    if (!barra || !caja) return;
    var botones = lista(barra.querySelectorAll('button'));
    var paneles = lista(caja.querySelectorAll('[data-panel]'));
    if (botones.length < 2 || botones.length !== paneles.length) return;

    barra.setAttribute('role', 'tablist');
    botones.forEach(function (b) { b.setAttribute('role', 'tab'); });
    paneles.forEach(function (p, i) {
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('tabindex', '0');
      p.setAttribute('aria-labelledby', botones[i].id);
    });

    function elegir(n, enfocar) {
      botones.forEach(function (b, i) {
        var activa = i === n;
        b.setAttribute('aria-selected', String(activa));
        b.tabIndex = activa ? 0 : -1;
        paneles[i].hidden = !activa;
      });
      if (enfocar) botones[n].focus();
    }

    botones.forEach(function (b, i) {
      b.addEventListener('click', function () { elegir(i, false); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % botones.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + botones.length) % botones.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = botones.length - 1;
        if (n === null) return;
        e.preventDefault();
        elegir(n, true);
      });
    });

    barra.hidden = false;
    caja.classList.add('con-pestanas');
    elegir(0, false);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  /* ---------- Colores de temporada ---------- */
  function colores() {
    var seccion = document.querySelector('[data-colores]');
    if (!seccion) return;
    var muestra = seccion.querySelector('[data-muestra]');
    var nombre = seccion.querySelector('[data-muestra-nombre]');
    var tonos = lista(seccion.querySelectorAll('[data-tono]'));
    if (!muestra || !tonos.length) return;

    function poner(boton) {
      tonos.forEach(function (t) { t.setAttribute('aria-pressed', String(t === boton)); });
      muestra.style.setProperty('--tono', boton.getAttribute('data-tono'));
      if (nombre) nombre.textContent = boton.getAttribute('data-nombre');
    }
    tonos.forEach(function (t) { t.addEventListener('click', function () { poner(t); }); });
    poner(tonos[0]);
  }

  /* ---------- Entrada de las teselas ---------- */
  function movimiento() {
    var raiz = document.documentElement;
    // movimiento.js añade «con-movimiento» solo si hay GSAP y no se pide reducir movimiento.
    if (!raiz.classList.contains('con-movimiento') || !window.gsap) return;
    var EASE = 'expo.out';
    var teselas = lista(document.querySelectorAll('[data-tesela]'));
    if (teselas.length) {
      gsap.fromTo(teselas, { opacity: 0, scale: 0.94 }, {
        opacity: 1, scale: 1, duration: 1.1, ease: EASE, stagger: 0.07, delay: 0.1,
        clearProps: 'transform'
      });
    }
    if (!window.ScrollTrigger) return;
    lista(document.querySelectorAll('[data-cascada]')).forEach(function (grupo) {
      gsap.from(grupo.children, {
        opacity: 0, scale: 0.94, duration: 1, ease: EASE, stagger: 0.08, clearProps: 'transform',
        scrollTrigger: { trigger: grupo, start: 'top 85%', once: true }
      });
    });
  }

  pestanas();
  colores();
  try {
    movimiento();
  } catch (err) {
    // Si algo falla, que nada se quede invisible.
    document.documentElement.classList.remove('mov');
    if (window.gsap) gsap.set('[data-tesela], [data-cascada] > *', { clearProps: 'all' });
  }
})();
