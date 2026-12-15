/* Cartera pública de Groba Capital.
   Generado por actualizar_cartera.py el 2026-12-15 a partir de la cuenta real.
   valor: base 100, rentabilidad ponderada por tiempo (los ingresos y retiradas no cuentan).
   indice: cierre del S&P 500 (ETF SPY) el mismo día.
   riesgoOperacion: media y máximo del capital arriesgado al abrir cada operación.
   Solo hay porcentajes: ni posiciones, ni operaciones, ni importes. */
window.CARTERA = {
  nombre: "Cartera Groba",
  dinero: "real",
  indiceNombre: "S&P 500",
  inicio: "2026-12-02",
  riesgoOperacion: { media: 0.4355, maximo: 0.9848 },
  valores: [
    { fecha: "2026-12-02", valor: 100.0000, indice: 736.33 },
    { fecha: "2026-12-03", valor: 483.5637, indice: 737.97 },
    { fecha: "2026-12-04", valor: 536.1411, indice: 723.12 },
    { fecha: "2026-12-07", valor: 566.6061, indice: 720.00 },
    { fecha: "2026-12-08", valor: 621.4517, indice: 721.19 },
    { fecha: "2026-12-09", valor: 3425.1725, indice: 720.92 },
    { fecha: "2026-12-10", valor: 3518.0837, indice: 699.50 },
    { fecha: "2026-12-11", valor: 2707.5006, indice: 708.13 },
    { fecha: "2026-12-14", valor: 2682.5713, indice: 700.47 }
  ]
};
