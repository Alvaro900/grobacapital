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
  var COL = { cartera: "#3fa86e", indice: "#c2c0b8", riesgo: "#6a8ce0", grid: "rgba(246,244,238,.12)", ink2: "#b5b3ac", surface: "#26292c" };  // sobre fondo oscuro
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
      var t = el("text", { x: lx, y: ly - 1, "font-size": small ? 11 : 12, fill: "#f1efe8", "font-family": font, "font-weight": 600 }, svg);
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

  function kpis(box) {
    var s = stats();
    if (!s) {
      box.innerHTML = G.vacio("La cartera empieza pronto", "Aquí se publicará su rentabilidad acumulada y la variación de cada día.");
      return null;
    }
    var idxN = G.esc(C.indiceNombre || "Índice");
    box.innerHTML = "<div class='kpis two'>" +
      tile("Rentabilidad acumulada", s.acumulada, 1, "desde el " + G.fecha(s.desde), true) +
      tile("Último día", s.dia, 2, G.fecha(s.diaFecha)) +
      "</div>";
    return s;
  }

  /* Operaciones cerradas: número, días de apertura y cierre, peso (% del capital al abrir),
     rentabilidad de la operación y aportación (peso × rentabilidad, en puntos del capital al abrir).
     Sin instrumentos ni importes. */
  function cerradas(box) {
    var L = (C.operaciones || []).filter(function (o) { return o && o.cierre && typeof o.rentabilidad === "number"; });
    if (!L.length) { box.hidden = true; return; }
    box.hidden = false;
    var corta = function (iso) { var p = iso.split("-"); return (+p[2]) + " " + G.MESES[+p[1] - 1]; };
    var dur = function (a, b) {
      var d = Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
      return d <= 0 ? "mismo día" : d === 1 ? "1 día" : d + " días";
    };
    var pp = function (x) {
      var v = x * 100;
      return (v > 0 ? "+" : "") + num(v, v !== 0 && Math.abs(v) < 10 ? 2 : 1).replace("-", "\u2212") + "\u00a0pp";
    };
    var cl = function (x) { return x > 0 ? "up" : x < 0 ? "down" : ""; };
    var gan = L.filter(function (o) { return o.rentabilidad > 0; }).length;
    // Ticker y tipo de operación se muestran velados: el texto es de relleno (no son los reales,
    // que no se publican), así que no se pueden leer ni en el código de la página.
    var relleno = function (n, a, b) {
      var L2 = "ABCDEFGHJKLMNPRSTUVWXYZ", w = "", k = a + ((n * 7) % (b - a + 1));
      for (var i = 0; i < k; i++) w += L2.charAt((n * 13 + i * 5) % L2.length);
      return w;
    };
    var velo = function (t) { return "<span class='velado' aria-hidden='true'>" + t + "</span><span class='sr'>oculto</span>"; };
    var filas = L.slice().reverse().map(function (o) {
      return "<tr><td>" + velo(relleno(o.n, 3, 4)) + "</td><td class='xo'>" + velo(o.n % 2 ? "Opción xxxx" : "Opción xxx") + "</td><td>" + corta(o.fecha) + "</td><td class='x'>" + corta(o.cierre) + "</td>" +
        "<td class='dim x'>" + dur(o.fecha, o.cierre) + "</td>" +
        "<td class='r'>" + num(o.riesgo * 100, 1) + "\u00a0%</td>" +
        "<td class='r " + cl(o.rentabilidad) + "'>" + G.pct(o.rentabilidad, 1, true) + "</td>" +
        "<td class='r " + cl(o.aportacion) + "'>" + pp(o.aportacion) + "</td></tr>";
    }).join("");
    box.innerHTML = "<div class='ops-head'><h2>Operaciones cerradas</h2><span>" + L.length + " cerradas · " + gan +
      " con ganancia</span></div><div class='ops-scroll'><table class='ops'><thead><tr>" +
      "<th scope='col'>Ticker</th><th scope='col' class='xo'>Operación</th><th scope='col'>Apertura</th><th scope='col' class='x'>Cierre</th><th scope='col' class='x'>Duración</th>" +
      "<th scope='col' class='r'>Peso</th><th scope='col' class='r'><span class='lg'>Rentabilidad</span><span class='sm'>Rent.</span></th><th scope='col' class='r'><span class='lg'>Aportación</span><span class='sm'>Aport.</span></th>" +
      "</tr></thead><tbody>" + filas + "</tbody></table></div>";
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
      var oc = document.getElementById("cerradas"); if (oc) cerradas(oc);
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
