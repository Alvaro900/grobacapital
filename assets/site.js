/* Groba Capital · cabecera, pie y utilidades comunes (sin dependencias).
   Cada página pone <body data-page="inicio|informes|cartera|contacto|legal" data-root="./ o ../">. */
(function () {
  var body = document.body;
  var page = body.getAttribute("data-page") || "";
  var root = body.getAttribute("data-root") || "./";

  /* Logotipo: la cresta de Groba, trazada como una cotización, sobre el nombre. */
  var LOGO = '<svg viewBox="0 0 170 26" aria-hidden="true" preserveAspectRatio="none">' +
    '<path d="M0 24.0 L4 25.0 L8 22.8 L11 22.8 L14 20.1 L17 21.8 L20 17.2 L24 17.9 L27 15.8 L31 14.7 L36 13.8 L39 15.3 L44 16.4 L49 16.0 L52 18.4 L55 17.2 L58 16.7 L61 18.5 L66 17.4 L71 14.8 L76 14.5 L79 12.4 L84 11.9 L89 7.1 L92 7.8 L97 5.5 L104 3.0 L106 5.2 L108 6.0 L110 5.2 L112 5.2 L115 7.0 L118 5.2 L122 8.3 L126 10.3 L130 11.0 L133 9.7 L137 11.0 L141 12.1 L145 14.5 L150 14.4 L155 18.0 L159 18.1 L163 20.4 L168 22.7 L170 22.0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';

  var links = [
    ["inicio", "index.html", "Inicio"],
    ["informes", "informes.html", "Informes"],
    ["cartera", "cartera.html", "Cartera"],
    ["contacto", "contacto.html", "Contacto"]
  ];

  var head = document.getElementById("top");
  if (head) {
    head.className = "top";
    head.innerHTML = '<div class="wrap"><a class="brand" href="' + root + 'index.html" aria-label="Groba Capital, inicio">' +
      '<div class="wm">' + LOGO + '<b>Groba</b><span>Capital</span></div></a>' +
      '<button class="burger" aria-expanded="false" aria-controls="menu">Menú</button>' +
      '<nav class="menu" id="menu" aria-label="Principal">' +
      links.map(function (l) {
        return '<a href="' + root + l[1] + '"' + (l[0] === page ? ' class="on" aria-current="page"' : "") + ">" + l[2] + "</a>";
      }).join("") + "</nav></div>";
    var b = head.querySelector(".burger"), m = head.querySelector(".menu");
    b.addEventListener("click", function () {
      var open = m.classList.toggle("open");
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Fondo de foto fija en todas las páginas (en inicio ya viene en el HTML)
  if (!document.querySelector(".fondo")) {
    var fo = document.createElement("div");
    fo.className = "fondo"; fo.setAttribute("aria-hidden", "true");
    fo.innerHTML = '<img src="' + root + 'assets/bolsa-2400.jpg" srcset="' + root + 'assets/bolsa-1200.jpg 1200w, ' + root +
      'assets/bolsa-2400.jpg 2400w" sizes="max(100vw, 168vh)" alt=""><div class="velo"></div>';
    body.insertBefore(fo, body.firstChild);
    document.documentElement.style.setProperty("--velo", "0.84");
  }

  // Inicio: la foto se oscurece al bajar y la barra aparece al pasar la portada
  if (page === "inicio" && document.querySelector(".portada")) {
    var raiz = document.documentElement, cuerpo = document.body, pend = false;
    var pinta = function () {
      pend = false;
      var h = window.innerHeight || 1, y = window.scrollY || 0, t = Math.min(1, y / (h * 0.9));
      raiz.style.setProperty("--velo", (0.55 + 0.30 * t).toFixed(3));
      raiz.style.setProperty("--logo", Math.max(0, 1 - y / (h * 0.45)).toFixed(3));
      cuerpo.classList.toggle("con-barra", y > h * 0.7);
    };
    window.addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(pinta); } }, { passive: true });
    window.addEventListener("resize", pinta);
    pinta();
  }

  var foot = document.getElementById("foot");
  if (foot) {
    var C = window.GROBA || {};
    foot.className = "foot";
    foot.innerHTML = '<div class="wrap"><div><b>Groba Capital</b>' +
      "<p>Análisis independiente de empresas y mercados. " +
      "Groba Capital no es un fondo de inversión, no gestiona dinero de terceros y no presta asesoramiento financiero. " +
      "Nada de lo publicado es una recomendación de compra o venta.</p>" +
      "<p>© " + new Date().getFullYear() + " Groba Capital</p>" +
      '<p>Foto de fondo: <a href="https://commons.wikimedia.org/wiki/File:Interior_del_Palacio_de_la_Bolsa,_Madrid,_Espa%C3%B1a,_2017_29.jpg" rel="noopener">«Interior del Palacio de la Bolsa, Madrid»</a>, de Benjamín Núñez González, ' +
      '<a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>, recortada y oscurecida.</p></div>' +
      '<div class="links"><a href="' + root + 'informes.html">Informes</a><a href="' + root + 'cartera.html">Cartera</a>' +
      '<a href="' + root + 'contacto.html">Contacto</a><a href="' + root + 'aviso-legal.html">Aviso legal</a>' +
      (C.instagram ? '<a href="https://instagram.com/' + C.instagram + '" rel="noopener">Instagram @' + C.instagram + "</a>" : "") +
      "</div></div>";
  }
})();

/* Utilidades de formato (español) */
window.G = {
  MESES: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
  fecha: function (iso) {
    var p = String(iso).split("-");
    return p.length === 3 ? (+p[2]) + " " + this.MESES[+p[1] - 1] + " " + p[0] : iso;
  },
  pct: function (x, dec, sign) {
    if (x === null || x === undefined || isNaN(x)) return "—";
    var s = (x * 100).toFixed(dec === undefined ? 1 : dec).replace(".", ",").replace("-", "−");
    return (sign && x > 0 ? "+" : "") + s + " %";
  },
  cls: function (x) { return x > 0 ? "up" : x < 0 ? "down" : ""; },
  vacio: function (titulo, texto) {
    return "<div class='empty'><svg viewBox='0 0 44 44' aria-hidden='true'><rect x='.5' y='.5' width='43' height='43' rx='5' fill='none' stroke='#cfc9bb'/>" +
      "<path d='M8 32 L17 20 L22 26 L28 15 L36 32' fill='none' stroke='#2c6a51' stroke-width='1.6' stroke-linejoin='round'/></svg>" +
      "<div><b>" + this.esc(titulo) + "</b><p>" + this.esc(texto) + "</p></div></div>";
  },
  esc: function (s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
};
