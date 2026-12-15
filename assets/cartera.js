/* Cálculos y gráfico de la cartera a partir de datos/cartera.js. Sólo rentabilidad en porcentaje:
   no se publican posiciones, instrumentos ni operaciones.
   Gráfico según la guía dataviz: una sola escala (rentabilidad acumulada en %, cartera e índice en base común),
   líneas de 2 px, punto final de 8 px con anillo del color del fondo, rejilla fina y sólida, referencia 0 % discontinua
   con su nombre, leyenda + etiquetas al final de cada línea, cruz con tooltip (ratón, dedo y teclado) y vista de tabla.
   Colores validados con validate_palette.js sobre el fondo #f6f4ee: cartera #14724a, índice #8d8b84 (gris de referencia). */
window.GrobaCartera = (function () {
  var C = window.CARTERA || {};
  var V = (C.valores || []).filter(function (x) { return x && x.fecha && x.valor > 0; })
    .sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
  var COL = { cartera: "#14724a", indice: "#8d8b84", riesgo: "#3b5ba5", grid: "#e3dfd4", ink2: "#62645f", surface: "#f6f4ee" };
  var SVGNS = "http://www.w3.org/2000/svg";
  var verRiesgo = false;  // al entrar, oculto: la línea de riesgo (escala derecha) se muestra con el botón

  function hasIdx() { return V.length > 1 && V[0].indice > 0 && V[V.length - 1].indice > 0; }

  /* Rentabilidades diarias de una serie (valor o índice) */
  function diarias(campo) {
    var r = [];
    for (var i = 1; i < V.length; i++) {
      var a = V[i - 1][campo], b = V[i][campo];
      if (a > 0 && b > 0) r.push({ fecha: V[i].fecha, r: b / a - 1 });
    }
    return r;
  }
  /* Volatilidad anualizada: desviación típica de las rentabilidades diarias × √252 */
  function vol(r) {
    if (r.length < 2) return null;
    var m = r.reduce(function (s, x) { return s + x.r; }, 0) / r.length;
    var v = r.reduce(function (s, x) { return s + (x.r - m) * (x.r - m); }, 0) / (r.length - 1);
    return Math.sqrt(v) * Math.sqrt(252);
  }

  function stats() {
    if (!V.length) return null;
    var first = V[0], last = V[V.length - 1], prev = V.length > 1 ? V[V.length - 2] : null;
    var peak = -Infinity, dd = 0;
    V.forEach(function (x) { peak = Math.max(peak, x.valor); dd = Math.min(dd, x.valor / peak - 1); });
    var r = diarias("valor"), peor = null;
    r.forEach(function (x) { if (!peor || x.r < peor.r) peor = x; });
    var vc = vol(r), vi = hasIdx() ? vol(diarias("indice")) : null;
    return {
      desde: first.fecha, hasta: last.fecha, sesiones: V.length,
      acumulada: last.valor / first.valor - 1,
      dia: prev ? last.valor / prev.valor - 1 : null,
      diaFecha: last.fecha,
      caida: dd,
      peor: peor,
      vol: vc,
      riesgo: vc !== null && vi ? vc / vi : null,
      indice: hasIdx() ? last.indice / first.indice - 1 : null
    };
  }

  /* Cifra con flecha de dirección (icono + color, nunca sólo color); la cifra va en tinta de texto. */
  function signed(x, dec) {
    if (x === null || x === undefined || isNaN(x)) return "<span class='num'>—</span>";
    var dir = x > 0 ? "up" : x < 0 ? "down" : "flat";
    var arrow = x > 0 ? "▲" : x < 0 ? "▼" : "";
    return (arrow ? "<span class='dir " + dir + "' aria-hidden='true'>" + arrow + "</span>" : "") +
      "<span class='num'>" + G.pct(x, dec, true) + "</span>";
  }
  function tile(l, x, dec, s, hero) {
    return "<div class='kpi" + (hero ? " big" : "") + "'><div class='l'>" + l + "</div><div class='v'>" + signed(x, dec) + "</div>" +
      (s ? "<div class='s'>" + s + "</div>" : "") + "</div>";
  }

  /* Cifra sin dirección (volatilidad, veces el riesgo del índice…) */
  function plainTile(l, txt, sub) {
    return "<div class='kpi'><div class='l'>" + l + "</div><div class='v'><span class='num'>" + txt + "</span></div>" +
      (sub ? "<div class='s'>" + sub + "</div>" : "") + "</div>";
  }
  function num(x, dec) { return x.toLocaleString("es-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }

  /* Escala con marcas redondas (1, 2, 2,5 o 5 × 10^n) */
  function ticks(lo, hi, n) {
    var raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, out = [];
    for (var v = a; v <= b + step / 2; v += step) out.push(+v.toFixed(10));
    return out;
  }

  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function chart(box) {
    box.textContent = "";
    if (V.length < 2) return;
    var idx = hasIdx();
    var OP = (C.operaciones || []).filter(function (o) { return o && o.fecha && o.riesgo >= 0; });
    var conR = verRiesgo && OP.length > 0;
    // rentabilidad acumulada en % (base común: 0 % el primer día)
    var p = V.map(function (x) { return (x.valor / V[0].valor - 1) * 100; });
    var q = idx ? V.map(function (x) { return x.indice > 0 ? (x.indice / V[0].indice - 1) * 100 : null; }) : [];
    var all = p.concat(q.filter(function (v) { return v !== null; })).concat([0]);
    var tk = ticks(Math.min.apply(null, all), Math.max.apply(null, all), 4);
    var lo = tk[0], hi = tk[tk.length - 1];

    var W = Math.max(300, Math.round(box.clientWidth || 960)), small = W < 600;
    var H = small ? 256 : 346, L = 44, T = 30, B = 30;  // T deja sitio a los títulos de los ejes
    var R = small ? 64 : 96;                      // hueco a la derecha para las etiquetas finales
    var RA = conR ? (small ? 38 : 46) : 0;        // y, si se ve el riesgo, para su escala
    R += RA;
    var X = function (i) { return L + (W - L - R) * i / (V.length - 1); };
    var Y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };

    // Leyenda (dos series: siempre; claves de línea)
    var leg = document.createElement("div");
    leg.className = "legend";
    [["cartera", C.nombre || "Cartera"], idx ? ["indice", C.indiceNombre || "Índice"] : null].forEach(function (s) {
      if (!s) return;
      var sp = document.createElement("span"), i = document.createElement("i");
      i.style.background = COL[s[0]];
      sp.appendChild(i); sp.appendChild(document.createTextNode(s[1]));
      leg.appendChild(sp);
    });
    if (OP.length) {
      if (conR) {
        var sr = document.createElement("span"), ir = document.createElement("i");
        ir.style.background = COL.riesgo;
        sr.appendChild(ir); sr.appendChild(document.createTextNode("Riesgo de cada operación (eje derecho)"));
        leg.appendChild(sr);
      }
      var tg = document.createElement("button");
      tg.type = "button"; tg.className = "toggle"; tg.setAttribute("aria-pressed", conR ? "true" : "false");
      tg.textContent = conR ? "Ocultar riesgo de operación" : "Ver riesgo de operación";
      tg.addEventListener("click", function () {
        verRiesgo = !verRiesgo; chart(box);
        var b2 = box.querySelector(".toggle"); if (b2) b2.focus();
      });
      leg.appendChild(tg);
    }
    box.appendChild(leg);

    var wrap = document.createElement("div");
    wrap.className = "plot";
    box.appendChild(wrap);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img",
      "aria-label": "Rentabilidad acumulada de " + (C.nombre || "la cartera") + (idx ? " frente a " + (C.indiceNombre || "el índice") : "") +
        " desde el " + G.fecha(V[0].fecha) + " hasta el " + G.fecha(V[V.length - 1].fecha) + ". Los datos están en la vista de tabla." }, wrap);
    var font = "Geist, system-ui, sans-serif";

    // Rejilla (fina, sólida) y marcas del eje Y
    tk.forEach(function (v) {
      if (Math.abs(v) < 1e-9) return;
      el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: COL.grid, "stroke-width": 1 }, svg);
      var t = el("text", { x: L - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 11, fill: COL.ink2, "font-family": font }, svg);
      t.textContent = G.pct(v / 100, Math.abs(v) < 1 && v % 1 ? 1 : 0, true);
    });
    // Referencia 0 % (discontinua, tinta secundaria, con su nombre)
    el("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: COL.ink2, "stroke-width": 1.5, "stroke-dasharray": "6 4", opacity: .55 }, svg);
    var z = el("text", { x: L - 8, y: Y(0) + 4, "text-anchor": "end", "font-size": 11, fill: COL.ink2, "font-family": font, "font-weight": 500 }, svg);
    z.textContent = "0 %";
    // Título del eje izquierdo (siempre)
    var tl = el("text", { x: 0, y: 12, "font-size": 11, fill: COL.ink2, "font-family": font, "font-weight": 600 }, svg);
    tl.textContent = conR ? "← Rentabilidad acumulada" : "Rentabilidad acumulada";
    // Fechas del eje X: primera y última
    [[0, "start"], [V.length - 1, "end"]].forEach(function (a) {
      var t = el("text", { x: X(a[0]), y: H - 8, "text-anchor": a[1], "font-size": 11, fill: COL.ink2, "font-family": font }, svg);
      t.textContent = G.fecha(V[a[0]].fecha);
    });

    function line(arr, color) {
      var d = "", pen = false;
      arr.forEach(function (v, i) {
        if (v === null) { pen = false; return; }
        d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1) + " "; pen = true;
      });
      el("path", { d: d, fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    }
    if (idx) line(q, COL.indice);
    line(p, COL.cartera);

    // Punto final + etiqueta (nombre corto y valor) al final de cada línea
    var ends = [{ v: p[p.length - 1], c: COL.cartera, n: "Cartera" }];
    if (idx && q[q.length - 1] !== null) ends.push({ v: q[q.length - 1], c: COL.indice, n: C.indiceNombre || "Índice" });
    ends.forEach(function (e) {
      e.y = Y(e.v);
      el("circle", { cx: X(V.length - 1), cy: e.y, r: 4, fill: e.c, stroke: COL.surface, "stroke-width": 2 }, svg);
    });
    // si las etiquetas chocan, se separan con una línea guía hasta su punto
    if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 30) {
      var up = ends[0].y <= ends[1].y ? 0 : 1, mid = (ends[0].y + ends[1].y) / 2;
      ends[up].ly = mid - 15; ends[1 - up].ly = mid + 15;
    }
    ends.forEach(function (e) {
      var ly = e.ly !== undefined ? e.ly : e.y, lx = X(V.length - 1) + 10 + RA;
      if (e.ly !== undefined || RA) el("line", { x1: X(V.length - 1) + 5, y1: e.y, x2: lx - 2, y2: ly, stroke: COL.ink2, "stroke-width": 1, opacity: .6 }, svg);
      var t = el("text", { x: lx, y: ly - 1, "font-size": small ? 11 : 12, fill: "#17191a", "font-family": font, "font-weight": 600 }, svg);
      t.textContent = G.pct(e.v / 100, 1, true);
      var n = el("text", { x: lx, y: ly + 12, "font-size": 10.5, fill: COL.ink2, "font-family": font }, svg);
      n.textContent = e.n;
    });

    // Riesgo por operación: su propia escala a la derecha (0 % – máximo), en azul, con puntos
    var opsDia = {};
    if (conR) {
      var rmax = Math.max.apply(null, OP.map(function (o) { return o.riesgo; }));
      var rhi = Math.max(0.25, Math.ceil(rmax * 4) / 4);
      var YR = function (v) { return Y(0) - (Y(0) - T) * v / rhi; };  // su 0 % coincide con el 0 % de la rentabilidad
      var ax = W - R + 8;
      [0, rhi / 4, rhi / 2, rhi * 3 / 4, rhi].forEach(function (v) {
        var t = el("text", { x: ax, y: YR(v) + 4, "font-size": 11, fill: COL.riesgo, "font-family": font }, svg);
        t.textContent = num(v * 100, 0) + "\u00a0%";
      });
      el("line", { x1: W - R + 2, x2: W - R + 2, y1: T, y2: Y(0), stroke: COL.riesgo, "stroke-width": 1, opacity: .35 }, svg);
      // Título del eje derecho
      var tr2 = el("text", { x: W, y: 12, "text-anchor": "end", "font-size": 11, fill: COL.riesgo, "font-family": font, "font-weight": 600 }, svg);
      tr2.textContent = small ? "Riesgo (% del capital) →" : "Riesgo por operación (% del capital) →";
      // cada operación en su sesión (o la siguiente); si hay varias el mismo día se reparten un poco
      var pos = OP.map(function (o) {
        var i = 0; while (i < V.length - 1 && V[i].fecha < o.fecha) i++;
        (opsDia[i] = opsDia[i] || []).push(o);
        return i;
      });
      var seen = {}, step = Math.min(10, (W - L - R) / Math.max(1, V.length - 1) / 4);
      var pts = OP.map(function (o, k) {
        var i = pos[k], m = opsDia[i].length, j = (seen[i] = (seen[i] || 0) + 1) - 1;
        return { x: X(i) + (j - (m - 1) / 2) * step, y: YR(o.riesgo), o: o };
      });
      el("path", { d: pts.map(function (q2, k) { return (k ? "L" : "M") + q2.x.toFixed(1) + " " + q2.y.toFixed(1); }).join(" "),
        fill: "none", stroke: COL.riesgo, "stroke-width": 2, "stroke-linejoin": "round", "stroke-dasharray": "1 0" }, svg);
      pts.forEach(function (q2) { el("circle", { cx: q2.x, cy: q2.y, r: 4, fill: COL.riesgo, stroke: COL.surface, "stroke-width": 2 }, svg); });
    }

    // Capa de interacción: cruz que busca la fecha más cercana + tooltip (ratón, dedo y teclado)
    var cross = el("line", { y1: T, y2: H - B, stroke: COL.ink2, "stroke-width": 1, opacity: 0 }, svg);
    var dotP = el("circle", { r: 4, fill: COL.cartera, stroke: COL.surface, "stroke-width": 2, opacity: 0 }, svg);
    var dotQ = idx ? el("circle", { r: 4, fill: COL.indice, stroke: COL.surface, "stroke-width": 2, opacity: 0 }, svg) : null;
    var hit = el("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent", tabindex: 0,
      "aria-label": "Recorre los días con las flechas", style: "cursor:crosshair;outline:none" }, svg);
    var tip = document.createElement("div");
    tip.className = "tip"; tip.setAttribute("role", "status"); tip.hidden = true;
    wrap.appendChild(tip);
    var cur = V.length - 1;

    function row(color, val, name, dec) {
      var r = document.createElement("div"); r.className = "row";
      var k = document.createElement("i"); k.style.background = color;
      var b = document.createElement("b"); b.textContent = typeof val === "string" ? val : G.pct(val, dec, true);
      var s = document.createElement("span"); s.textContent = name;
      r.appendChild(k); r.appendChild(b); r.appendChild(s);
      return r;
    }
    function show(i) {
      cur = Math.max(0, Math.min(V.length - 1, i));
      var x = X(cur);
      cross.setAttribute("x1", x); cross.setAttribute("x2", x); cross.setAttribute("opacity", .5);
      dotP.setAttribute("cx", x); dotP.setAttribute("cy", Y(p[cur])); dotP.setAttribute("opacity", 1);
      if (dotQ && q[cur] !== null) { dotQ.setAttribute("cx", x); dotQ.setAttribute("cy", Y(q[cur])); dotQ.setAttribute("opacity", 1); }
      tip.textContent = "";
      var h = document.createElement("div"); h.className = "d"; h.textContent = G.fecha(V[cur].fecha); tip.appendChild(h);
      tip.appendChild(row(COL.cartera, p[cur] / 100, C.nombre || "Cartera", 2));
      if (idx && q[cur] !== null) tip.appendChild(row(COL.indice, q[cur] / 100, C.indiceNombre || "Índice", 2));
      if (cur > 0) {
        var dd = document.createElement("div"); dd.className = "s";
        dd.textContent = "Día: " + G.pct(V[cur].valor / V[cur - 1].valor - 1, 2, true);
        tip.appendChild(dd);
      }
      (opsDia[cur] || []).forEach(function (o) {
        tip.appendChild(row(COL.riesgo, num(o.riesgo * 100, 1) + "\u00a0%", "riesgo, operación " + o.n));
      });
      tip.hidden = false;
      var sc = wrap.clientWidth / W, left = x * sc + 14, tw = tip.offsetWidth;
      if (left + tw > wrap.clientWidth) left = x * sc - tw - 14;
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = (T * sc) + "px";
    }
    function hide() {
      tip.hidden = true;
      [cross, dotP, dotQ].forEach(function (n) { if (n) n.setAttribute("opacity", 0); });
    }
    function fromEvent(ev) {
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width;
      return Math.round((x - L) / (W - L - R) * (V.length - 1));
    }
    hit.addEventListener("pointermove", function (ev) { show(fromEvent(ev)); });
    hit.addEventListener("pointerdown", function (ev) { show(fromEvent(ev)); });
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("focus", function () { show(cur); });
    hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") { show(cur - 1); ev.preventDefault(); }
      else if (ev.key === "ArrowRight") { show(cur + 1); ev.preventDefault(); }
      else if (ev.key === "Home") { show(0); ev.preventDefault(); }
      else if (ev.key === "End") { show(V.length - 1); ev.preventDefault(); }
      else if (ev.key === "Escape") { hide(); }
    });

    // Vista de tabla (el gemelo accesible del gráfico)
    var btn = document.createElement("button");
    btn.className = "tablebtn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false");
    btn.textContent = "Ver los datos en tabla";
    var tbl = document.createElement("div"); tbl.className = "datatable"; tbl.hidden = true;
    var t = document.createElement("table"); t.className = "t";
    var thead = t.createTHead().insertRow();
    ["Fecha", C.nombre || "Cartera", "Día", idx ? (C.indiceNombre || "Índice") : null].forEach(function (h, j) {
      if (h === null) return;
      var th = document.createElement("th"); th.textContent = h; if (j) th.className = "r"; thead.appendChild(th);
    });
    var tb = t.createTBody();
    V.slice().reverse().forEach(function (x, k) {
      var i = V.length - 1 - k, tr = tb.insertRow();
      [G.fecha(x.fecha), G.pct(p[i] / 100, 2, true), i ? G.pct(x.valor / V[i - 1].valor - 1, 2, true) : "—",
        idx ? (q[i] === null ? "—" : G.pct(q[i] / 100, 2, true)) : null].forEach(function (v, j) {
        if (v === null) return;
        var td = tr.insertCell(); td.textContent = v; if (j) td.className = "r";
      });
    });
    tbl.appendChild(t);
    btn.addEventListener("click", function () {
      tbl.hidden = !tbl.hidden;
      btn.setAttribute("aria-expanded", tbl.hidden ? "false" : "true");
      btn.textContent = tbl.hidden ? "Ver los datos en tabla" : "Ocultar la tabla";
    });
    box.appendChild(btn);
    box.appendChild(tbl);
  }

  /* Riesgo por operación: una barra por operación, en orden (sin fechas ni instrumentos).
     Barras finas con la punta redondeada de 4 px apoyadas en la base, media como referencia
     discontinua con su nombre, etiquetas directas sólo en el máximo y la última, y tooltip
     por barra (ratón, dedo y teclado). */
  function riesgoChart(box) {
    box.textContent = "";
    var O = (C.operaciones || []).filter(function (o) { return o && o.riesgo >= 0; });
    if (!O.length) return false;
    var W = Math.max(300, Math.round(box.clientWidth || 960)), small = W < 600;
    var H = small ? 220 : 280, L = 44, T = 22, B = 34, R = 12;
    var max = Math.max.apply(null, O.map(function (o) { return o.riesgo; }));
    var hi = Math.max(0.25, Math.ceil(max * 4) / 4), tk = [];
    for (var v = 0; v <= hi + 1e-9; v += 0.25) tk.push(+v.toFixed(2));
    var slot = (W - L - R) / O.length, bw = Math.max(4, Math.min(28, slot * 0.6));
    var X = function (i) { return L + slot * (i + 0.5); };
    var Y = function (v) { return T + (H - T - B) * (1 - v / hi); };
    var font = "Geist, system-ui, sans-serif";

    var wrap = document.createElement("div"); wrap.className = "plot"; box.appendChild(wrap);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img",
      "aria-label": "Porcentaje del capital arriesgado en cada una de las " + O.length + " operaciones, de la primera a la última." }, wrap);

    tk.forEach(function (v) {
      el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: v ? COL.grid : COL.ink2, "stroke-width": 1, opacity: v ? 1 : .6 }, svg);
      var t = el("text", { x: L - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 11, fill: COL.ink2, "font-family": font }, svg);
      t.textContent = num(v * 100, 0) + "\u00a0%";
    });

    // Media como referencia (discontinua, con su nombre)
    var media = O.reduce(function (a, o) { return a + o.riesgo; }, 0) / O.length;
    el("line", { x1: L, x2: W - R, y1: Y(media), y2: Y(media), stroke: COL.ink2, "stroke-width": 1.5, "stroke-dasharray": "6 4", opacity: .55 }, svg);
    var mt = el("text", { x: W - R, y: Y(media) - 6, "text-anchor": "end", "font-size": 11, fill: COL.ink2, "font-family": font, "font-weight": 500 }, svg);
    mt.textContent = "Media " + num(media * 100, 1) + "\u00a0%";

    var bars = [];
    O.forEach(function (o, i) {
      var x = X(i) - bw / 2, y = Y(o.riesgo), y0 = Y(0), r = Math.min(4, bw / 2, y0 - y);
      var d = "M" + x + " " + y0 + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y +
        "H" + (x + bw - r) + "Q" + (x + bw) + " " + y + " " + (x + bw) + " " + (y + r) + "V" + y0 + "Z";
      bars.push(el("path", { d: d, fill: COL.cartera }, svg));
      if (O.length <= 24 || i === 0 || i === O.length - 1 || (i + 1) % 5 === 0) {
        var t = el("text", { x: X(i), y: H - 14, "text-anchor": "middle", "font-size": 11, fill: COL.ink2, "font-family": font }, svg);
        t.textContent = String(o.n || i + 1);
      }
    });
    var ax = el("text", { x: L, y: H - 1, "font-size": 11, fill: COL.ink2, "font-family": font }, svg);
    ax.textContent = "Operación, de la primera a la última";

    // Etiquetas directas: el máximo y la última
    var iMax = 0; O.forEach(function (o, i) { if (o.riesgo > O[iMax].riesgo) iMax = i; });
    [iMax, O.length - 1].filter(function (v, k, a) { return a.indexOf(v) === k; }).forEach(function (i) {
      var t = el("text", { x: X(i), y: Y(O[i].riesgo) - 6, "text-anchor": "middle", "font-size": small ? 11 : 12,
        fill: "#17191a", "font-family": font, "font-weight": 600 }, svg);
      t.textContent = num(O[i].riesgo * 100, 1) + "\u00a0%";
    });

    // Interacción: zona de impacto por operación, más ancha que la barra
    var hit = el("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent", tabindex: 0,
      "aria-label": "Recorre las operaciones con las flechas", style: "cursor:pointer;outline:none" }, svg);
    var tip = document.createElement("div"); tip.className = "tip"; tip.setAttribute("role", "status"); tip.hidden = true;
    wrap.appendChild(tip);
    var cur = O.length - 1;
    function show(i) {
      cur = Math.max(0, Math.min(O.length - 1, i));
      bars.forEach(function (b, k) { b.setAttribute("opacity", k === cur ? 1 : .45); });
      var o = O[cur];
      tip.textContent = "";
      var h = document.createElement("div"); h.className = "d"; h.textContent = "Operación " + (o.n || cur + 1); tip.appendChild(h);
      var r = document.createElement("div"); r.className = "row";
      var k = document.createElement("i"); k.style.background = COL.cartera; k.style.height = "8px";
      var b = document.createElement("b"); b.textContent = num(o.riesgo * 100, 1) + "\u00a0%";
      var sp = document.createElement("span"); sp.textContent = "del capital";
      r.appendChild(k); r.appendChild(b); r.appendChild(sp); tip.appendChild(r);
      if (typeof o.cartera === "number") {
        var c = document.createElement("div"); c.className = "s";
        c.textContent = "Cartera al abrirla: " + G.pct(o.cartera, 1, true);
        tip.appendChild(c);
      }
      tip.hidden = false;
      var sc = wrap.clientWidth / W, x = X(cur) * sc, left = x + 14, tw = tip.offsetWidth;
      if (left + tw > wrap.clientWidth) left = x - tw - 14;
      tip.style.left = Math.max(0, left) + "px";
      tip.style.top = (T * sc) + "px";
    }
    function hide() { tip.hidden = true; bars.forEach(function (b) { b.setAttribute("opacity", 1); }); }
    function fromEvent(ev) {
      var rc = svg.getBoundingClientRect(), x = (ev.clientX - rc.left) * W / rc.width;
      return Math.floor((x - L) / slot);
    }
    hit.addEventListener("pointermove", function (ev) { show(fromEvent(ev)); });
    hit.addEventListener("pointerdown", function (ev) { show(fromEvent(ev)); });
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("focus", function () { show(cur); });
    hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") { show(cur - 1); ev.preventDefault(); }
      else if (ev.key === "ArrowRight") { show(cur + 1); ev.preventDefault(); }
      else if (ev.key === "Home") { show(0); ev.preventDefault(); }
      else if (ev.key === "End") { show(O.length - 1); ev.preventDefault(); }
      else if (ev.key === "Escape") { hide(); }
    });

    // Vista de tabla
    var btn = document.createElement("button");
    btn.className = "tablebtn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false");
    btn.textContent = "Ver las operaciones en tabla";
    var tbl = document.createElement("div"); tbl.className = "datatable"; tbl.hidden = true;
    var t = document.createElement("table"); t.className = "t";
    var th = t.createTHead().insertRow();
    ["Operación", "Capital arriesgado", "Cartera al abrirla"].forEach(function (x, j) {
      var c = document.createElement("th"); c.textContent = x; if (j) c.className = "r"; th.appendChild(c);
    });
    var tb = t.createTBody();
    O.slice().reverse().forEach(function (o, k) {
      var tr = tb.insertRow();
      [String(o.n || O.length - k), num(o.riesgo * 100, 1) + "\u00a0%",
        typeof o.cartera === "number" ? G.pct(o.cartera, 1, true) : "—"].forEach(function (v, j) {
        var td = tr.insertCell(); td.textContent = v; if (j) td.className = "r";
      });
    });
    tbl.appendChild(t);
    btn.addEventListener("click", function () {
      tbl.hidden = !tbl.hidden;
      btn.setAttribute("aria-expanded", tbl.hidden ? "false" : "true");
      btn.textContent = tbl.hidden ? "Ver las operaciones en tabla" : "Ocultar la tabla";
    });
    box.appendChild(btn); box.appendChild(tbl);
    return true;
  }

  function kpis(box) {
    var s = stats();
    if (!s) {
      box.innerHTML = G.vacio("La cartera empieza pronto", "Aquí se publicará su rentabilidad acumulada y la variación de cada día.");
      return null;
    }
    var idxN = G.esc(C.indiceNombre || "Índice");
    box.innerHTML = "<div class='kpis'>" +
      tile("Rentabilidad acumulada", s.acumulada, 1, "desde el " + G.fecha(s.desde), true) +
      "<div class='kpi-side'>" +
      tile("Último día", s.dia, 2, G.fecha(s.diaFecha)) +
      (s.indice !== null ? tile(idxN, s.indice, 1, "mismo periodo") : "") +
      plainTile("Sesiones", String(s.sesiones), "días de bolsa publicados") +
      "</div></div>" +
      "<h2 class='kpi-h'>Riesgo</h2>" +
      "<div class='kpis-risk'>" +
      (C.riesgoOperacion ?
        plainTile("Riesgo medio por operación", num(C.riesgoOperacion.media * 100, 1) + "\u00a0%", "del capital, al abrir cada operación") +
        plainTile("Riesgo máximo por operación", num(C.riesgoOperacion.maximo * 100, 1) + "\u00a0%", "del capital, en una sola operación") : "") +
      tile("Peor día", s.peor ? s.peor.r : null, 1, s.peor ? G.fecha(s.peor.fecha) : "hace falta más de un día") +
      tile("Máxima caída", s.caida, 1, "desde un máximo") +
      plainTile("Volatilidad", s.vol !== null ? num(s.vol * 100, 0) + "\u00a0%" : "—", "anualizada") +
      plainTile("Riesgo frente al " + idxN, s.riesgo !== null ? num(s.riesgo, 1) + "\u00a0×" : "—",
        "veces la volatilidad del índice") +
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
      var gr = document.getElementById("grafico"), w0 = gr.clientWidth;
      gr.style.display = V.length < 2 ? "none" : "";
      chart(gr);
      var ro = document.getElementById("riesgo-ops"), sec = document.getElementById("riesgo-sec");
      if (ro && sec) { sec.hidden = false; sec.hidden = !riesgoChart(ro); }  // visible antes de medir el ancho
      var w1 = ro ? ro.clientWidth : 0;
      window.addEventListener("resize", function () {
        if (ro && Math.abs(ro.clientWidth - w1) > 40) { w1 = ro.clientWidth; riesgoChart(ro); }
      });
      window.addEventListener("resize", function () {  // redibuja al cambiar el ancho (móvil girado, ventana)
        var w = gr.clientWidth; if (Math.abs(w - w0) > 40) { w0 = w; chart(gr); }
      });
    },
    resumen: function (box) {
      var s = stats();
      if (!s) { box.innerHTML = G.vacio("La cartera empieza pronto", "Se publicará la rentabilidad acumulada y la del último día."); return; }
      box.innerHTML = "<div class='kpis two'>" +
        tile("Rentabilidad acumulada", s.acumulada, 1, "desde el " + G.fecha(s.desde)) +
        tile("Último día", s.dia, 2, G.fecha(s.diaFecha)) + "</div>";
    }
  };
})();
