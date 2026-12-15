/* Cartera pública de Groba Capital.
   Generado por actualizar_cartera.py el 2026-12-15 a partir de la cuenta real.
   valor: base 100, rentabilidad ponderada por tiempo (los ingresos y retiradas no cuentan).
   indice: cierre del S&P 500 (ETF SPY) el mismo día.
   riesgoOperacion: media y máximo del capital arriesgado al abrir cada operación.
   operaciones: cada operación en orden (día de apertura, sin instrumento): % del capital arriesgado y
                rentabilidad acumulada de la cartera al abrirla; si está cerrada, día de cierre,
                rentabilidad de la operación y aportación (riesgo × rentabilidad, en tanto por uno del capital).
   Solo hay porcentajes: ni posiciones, ni operaciones, ni importes. */
window.CARTERA = {
  nombre: "Cartera Groba",
  dinero: "real",
  indiceNombre: "S&P 500",
  inicio: "2026-12-02",
  riesgoOperacion: { media: 0.4359, maximo: 0.9848 },
  operaciones: [
    { n: 1, fecha: "2026-12-02", riesgo: 0.8482, cartera: 0.0000, cierre: "2026-12-03", rentabilidad: 6.8049, aportacion: 5.7716 },
    { n: 2, fecha: "2026-12-03", riesgo: 0.9316, cartera: 0.0000, cierre: "2026-12-04", rentabilidad: 0.4468, aportacion: 0.4162 },
    { n: 3, fecha: "2026-12-07", riesgo: 0.2588, cartera: 4.3614, cierre: "2026-12-07", rentabilidad: -0.0714, aportacion: -0.0185 },
    { n: 4, fecha: "2026-12-08", riesgo: 0.9848, cartera: 4.6661, cierre: "2026-12-09", rentabilidad: 5.1316, aportacion: 5.0536 },
    { n: 5, fecha: "2026-12-10", riesgo: 0.0513, cartera: 33.2517, cierre: "2026-12-10", rentabilidad: -0.3391, aportacion: -0.0174 },
    { n: 6, fecha: "2026-12-10", riesgo: 0.1384, cartera: 33.2517, cierre: "2026-12-10", rentabilidad: -0.2903, aportacion: -0.0402 },
    { n: 7, fecha: "2026-12-10", riesgo: 0.1474, cartera: 33.2517, cierre: "2026-12-11", rentabilidad: -1.0000, aportacion: -0.1474 },
    { n: 8, fecha: "2026-12-14", riesgo: 0.1271, cartera: 26.0750, cierre: "2026-12-14", rentabilidad: -0.0667, aportacion: -0.0085 }
  ],
  valores: [
    { fecha: "2026-12-02", valor: 100.0000, indice: 736.33 },
    { fecha: "2026-12-03", valor: 483.5637, indice: 737.97 },
    { fecha: "2026-12-04", valor: 536.1411, indice: 723.12 },
    { fecha: "2026-12-07", valor: 566.6061, indice: 720.00 },
    { fecha: "2026-12-08", valor: 621.4517, indice: 721.19 },
    { fecha: "2026-12-09", valor: 3425.1725, indice: 720.92 },
    { fecha: "2026-12-10", valor: 3518.0837, indice: 699.50 },
    { fecha: "2026-12-11", valor: 2707.5006, indice: 708.13 },
    { fecha: "2026-12-14", valor: 2682.5713, indice: 704.03 }
  ]
};
