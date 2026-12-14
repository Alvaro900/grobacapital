/* Pinta la lista de informes a partir de datos/informes.js */
window.GrobaInformes = {
  lista: function (el, max) {
    var root = document.body.getAttribute("data-root") || "./";
    var L = (window.INFORMES || []).slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
    if (max) L = L.slice(0, max);
    if (!L.length) {
      el.innerHTML = G.vacio("Todavía no hay informes publicados", "Los análisis aparecerán aquí en cuanto se publiquen.");
      return;
    }
    el.innerHTML = '<ul class="reports">' + L.map(function (r) {
      var href = root + r.archivo;
      return "<li><div class='date'>" + G.esc(G.fecha(r.fecha)) + "</div><div>" +
        (r.tipo || r.ticker ? "<div class='tags'>" + (r.tipo ? "<span class='tag'>" + G.esc(r.tipo) + "</span>" : "") +
          (r.ticker ? "<span class='tag'>$" + G.esc(r.ticker) + "</span>" : "") + "</div>" : "") +
        "<h3><a href='" + G.esc(href) + "'>" + G.esc(r.titulo) + "</a></h3>" +
        (r.resumen ? "<p>" + G.esc(r.resumen) + "</p>" : "") + "</div>" +
        "<a class='go' href='" + G.esc(href) + "'>Leer →</a></li>";
    }).join("") + "</ul>";
  }
};
