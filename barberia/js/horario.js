/* ==========================================================================
   HORARIO — "Abierto ahora / Cerrado" con la hora real de Madrid.
   Formato en negocio.js:  horario.lunes = [["10:00","14:00"], ["16:30","20:30"]]
   Día sin tramos ([]) = cerrado. Un tramo que pasa de medianoche
   (["20:00","01:30"]) se entiende como que cierra al día siguiente.
   ========================================================================== */
(function () {
  'use strict';

  var DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  var NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var INGLES = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  var MINUTOS_DIA = 1440;

  function aMinutos(hora) {
    var p = String(hora).split(':');
    return Number(p[0]) * 60 + Number(p[1] || 0);
  }

  /** Día (0 = lunes) y minuto actual en Madrid, sin depender de la zona del móvil. */
  function ahoraEnMadrid(fecha) {
    var partes = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(fecha || new Date());
    var v = {};
    partes.forEach(function (p) { v[p.type] = p.value; });
    return { dia: INGLES[v.weekday], minuto: Number(v.hour) * 60 + Number(v.minute) };
  }

  function tramosDe(horario, dia) {
    return ((horario && horario[DIAS[dia]]) || []).map(function (t) {
      var ini = aMinutos(t[0]), fin = aMinutos(t[1]);
      if (fin <= ini) fin += MINUTOS_DIA;
      return { ini: ini, fin: fin, abre: t[0], cierra: t[1] };
    });
  }

  function buscarAbierto(horario, ahora) {
    var hoy = tramosDe(horario, ahora.dia).filter(function (t) { return ahora.minuto >= t.ini && ahora.minuto < t.fin; });
    if (hoy.length) return hoy[0];
    var ayer = (ahora.dia + 6) % 7;
    var madrugada = tramosDe(horario, ayer).filter(function (t) { return t.fin > MINUTOS_DIA && ahora.minuto + MINUTOS_DIA < t.fin; });
    return madrugada[0] || null;
  }

  function proximaApertura(horario, ahora) {
    for (var salto = 0; salto < 8; salto++) {
      var dia = (ahora.dia + salto) % 7;
      var tramos = tramosDe(horario, dia).filter(function (t) { return salto > 0 || t.ini > ahora.minuto; });
      if (tramos.length) {
        var cuando = salto === 0 ? 'hoy' : salto === 1 ? 'mañana' : 'el ' + NOMBRES[dia].toLowerCase();
        return { cuando: cuando, hora: tramos[0].abre };
      }
    }
    return null;
  }

  /** { abierto, texto, detalle } listo para pintar. */
  function estado(horario, fecha) {
    var ahora = ahoraEnMadrid(fecha);
    var tramo = buscarAbierto(horario, ahora);
    if (tramo) {
      var quedan = (tramo.fin - ahora.minuto + MINUTOS_DIA) % MINUTOS_DIA;
      return { abierto: true, texto: quedan <= 30 ? 'Cierra pronto' : 'Abierto ahora', detalle: 'hasta las ' + tramo.cierra };
    }
    var prox = proximaApertura(horario, ahora);
    return { abierto: false, texto: 'Cerrado ahora', detalle: prox ? 'abre ' + prox.cuando + ' a las ' + prox.hora : '' };
  }

  function textoDia(horario, dia) {
    var tramos = (horario && horario[DIAS[dia]]) || [];
    if (!tramos.length) return 'Cerrado';
    return tramos.map(function (t) { return t[0] + '–' + t[1]; }).join(' y ');
  }

  window.HORARIO = { DIAS: DIAS, NOMBRES: NOMBRES, estado: estado, textoDia: textoDia, ahoraEnMadrid: ahoraEnMadrid };
})();
