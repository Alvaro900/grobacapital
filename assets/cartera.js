/* Cálculos y gráfico de la cartera a partir de datos/cartera.js. Sólo rentabilidad en porcentaje:
   no se publican posiciones, instrumentos ni operaciones. */
window.GrobaCartera = (function () {
  var C = window.CARTERA || {};
  var V = (C.valores || []).filter(function (x) { return x && x.fecha && x.valor > 0; })
    .sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });

  function stats() {
    if (!V.length) return null;
    var first = V[0], last = V[V.length - 1], prev = V.length > 1 ? V[V.length - 2] : null;
    var peak = -Infinity, dd = 0;
    V.forEach(function (x) { peak = Math.max(peak, x.valor); dd = Math.min(dd, x.valor / peak - 1); });
    var idx = V.filter(function (x) { return x.indice > 0; });
    var idxRet = idx.length > 1 && idx[0].fecha === first.fecha ? last.indice / first.indice - 1 : null;
    return {
      desde: first.fecha, hasta: last.fecha,
      acumulada: last.valor / first.valor - 1,
      dia: prev ? last.valor / prev.valor - 1 : null,
      diaFecha: last.fecha,
      caida: dd,
      indice: last.indice > 0 ? idxRet : null
    };
  }

  function kpi(l, v, s, c) {
    return "<div class='kpi'><div class='l'>" + l + "</div><div class='v " + (c || "") + "'>" + v + "</div>" +
      (s ? "<div class='s'>" + s + "</div>" : "") + "</div>";
  }

  function chart(el) {
    if (V.length < 2) { el.innerHTML = ""; return; }
    var W = Math.max(300, Math.round(el.clientWidth || 960)), H = W < 600 ? 230 : 320, L = 48, R = 10, T = 14, B = 28;
    var hasIdx = V[0].indice > 0 && V[V.length - 1].indice > 0;
    var p = V.map(function (x) { return x.valor / V[0].valor * 100; });
    var q = hasIdx ? V.map(function (x) { return x.indice > 0 ? x.indice / V[0].indice * 100 : null; }) : [];
    var all = p.concat(q.filter(function (x) { return x !== null; }));
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    var pad = Math.max((hi - lo) * 0.12, 0.5); lo -= pad; hi += pad;
    var X = function (i) { return L + (W - L - R) * (V.length === 1 ? 0 : i / (V.length - 1)); };
    var Y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var path = function (arr) {
      var d = "", pen = false;
      arr.forEach(function (v, i) { if (v === null) { pen = false; return; } d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1) + " "; pen = true; });
      return d;
    };
    var g = "";
    for (var k = 0; k <= 4; k++) {
      var v = lo + (hi - lo) * k / 4, y = Y(v);
      g += "<line x1='" + L + "' x2='" + (W - R) + "' y1='" + y.toFixed(1) + "' y2='" + y.toFixed(1) + "' stroke='#e3dfd4'/>" +
        "<text x='" + (L - 8) + "' y='" + (y + 4).toFixed(1) + "' text-anchor='end' font-size='11' fill='#7a7c7b' font-family='Geist, system-ui, sans-serif'>" + G.pct(v / 100 - 1, 0, true) + "</text>";
    }
    g += "<line x1='" + L + "' x2='" + (W - R) + "' y1='" + Y(100).toFixed(1) + "' y2='" + Y(100).toFixed(1) + "' stroke='#9a9c9b' stroke-dasharray='3 4'/>";
    g += "<text x='" + L + "' y='" + (H - 8) + "' font-size='11' fill='#7a7c7b' font-family='Geist, system-ui, sans-serif'>" + G.fecha(V[0].fecha) + "</text>" +
      "<text x='" + (W - R) + "' y='" + (H - 8) + "' font-size='11' fill='#7a7c7b' font-family='Geist, system-ui, sans-serif' text-anchor='end'>" + G.fecha(V[V.length - 1].fecha) + "</text>";
    if (hasIdx) g += "<path d='" + path(q) + "' fill='none' stroke='#9a9c9b' stroke-width='1.6'/>";
    g += "<path d='" + path(p) + "' fill='none' stroke='#1f4d3a' stroke-width='2.4' stroke-linejoin='round'/>";
    el.innerHTML = "<div class='legend'><span><i style='background:#1f4d3a'></i>" + G.esc(C.nombre || "Cartera") + "</span>" +
      (hasIdx ? "<span><i style='background:#9a9c9b'></i>" + G.esc(C.indiceNombre || "Índice") + "</span>" : "") + "</div>" +
      "<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Rentabilidad acumulada de la cartera'>" + g + "</svg>";
  }

  function kpis(el) {
    var s = stats();
    if (!s) {
      el.innerHTML = G.vacio("La cartera empieza pronto", "Aquí se publicará su rentabilidad acumulada y la variación de cada día.");
      return null;
    }
    el.innerHTML = "<div class='kpis'>" +
      kpi("Rentabilidad acumulada", G.pct(s.acumulada, 1, true), "desde el " + G.fecha(s.desde), G.cls(s.acumulada)) +
      kpi("Último día", G.pct(s.dia, 2, true), G.fecha(s.diaFecha), G.cls(s.dia)) +
      kpi("Máxima caída", G.pct(s.caida, 1, true), "desde un máximo", s.caida < 0 ? "down" : "") +
      kpi(G.esc(C.indiceNombre || "Índice"), G.pct(s.indice, 1, true), "mismo periodo", G.cls(s.indice)) +
      "</div>";
    return s;
  }

  return {
    pagina: function () {
      var info = document.getElementById("cartera-info");
      if (info) {
        info.innerHTML = "<span>Dinero " + (C.dinero === "real" ? "real" : "simulado, no es una cuenta real") + "</span>" +
          (V.length ? "<span>Actualizada el " + G.fecha(V[V.length - 1].fecha) + "</span>" : "");
      }
      kpis(document.getElementById("kpis"));
      var gr = document.getElementById("grafico"), w0 = 0;
      chart(gr);
      window.addEventListener("resize", function () {  // redibuja al cambiar el ancho (móvil girado, ventana)
        var w = gr.clientWidth; if (Math.abs(w - w0) > 40) { w0 = w; chart(gr); }
      });
      gr.style.display = V.length < 2 ? "none" : "";
    },
    resumen: function (el) {
      var s = stats();
      if (!s) { el.innerHTML = G.vacio("La cartera empieza pronto", "Se publicará la rentabilidad acumulada y la del último día."); return; }
      el.innerHTML = "<div class='kpis two'>" +
        kpi("Rentabilidad acumulada", G.pct(s.acumulada, 1, true), "desde el " + G.fecha(s.desde), G.cls(s.acumulada)) +
        kpi("Último día", G.pct(s.dia, 2, true), G.fecha(s.diaFecha), G.cls(s.dia)) + "</div>";
    }
  };
})();
