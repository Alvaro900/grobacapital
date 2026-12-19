/* Cartera pública de Groba Capital.
   Generado por actualizar_cartera.py el 2026-12-19 a partir de la cuenta real.
   valor: base 100, rentabilidad ponderada por tiempo (los ingresos y retiradas no cuentan).
   indice: cierre del S&P 500 (ETF SPY) el mismo día.
   riesgoOperacion: media y máximo del capital arriesgado al abrir cada operación.
   operaciones: cada operación en orden (día de apertura, sin instrumento): % del capital arriesgado y
                rentabilidad acumulada de la cartera al abrirla; si está cerrada, día de cierre,
                rentabilidad de la operación y aportación (resultado entre el capital al abrirla), ambas con comisiones.
   Solo hay porcentajes: ni posiciones, ni operaciones, ni importes. */
window.CARTERA = {
  nombre: "Cartera Groba",
  dinero: "real",
  indiceNombre: "S&P 500",
  inicio: "2026-12-02",
  riesgoOperacion: { media: 0.3458, maximo: 0.9848 },
  operaciones: [
    { n: 1, fecha: "2026-12-02", riesgo: 0.8536, cartera: 0.0000, cierre: "2026-12-03", rentabilidad: 4.5837, aportacion: 5.2333 },
    { n: 2, fecha: "2026-12-03", riesgo: 0.9316, cartera: 0.0000, cierre: "2026-12-04", rentabilidad: -0.1098, aportacion: -0.1323 },
    { n: 3, fecha: "2026-12-07", riesgo: 0.2588, cartera: 4.3614, cierre: "2026-12-07", rentabilidad: -0.0892, aportacion: -0.0233 },
    { n: 4, fecha: "2026-12-08", riesgo: 0.9848, cartera: 4.6661, cierre: "2026-12-09", rentabilidad: 5.1194, aportacion: 5.0503 },
    { n: 5, fecha: "2026-12-10", riesgo: 0.0513, cartera: 33.2517, cierre: "2026-12-10", rentabilidad: -0.3485, aportacion: -0.0180 },
    { n: 6, fecha: "2026-12-10", riesgo: 0.1384, cartera: 33.2517, cierre: "2026-12-10", rentabilidad: -0.2939, aportacion: -0.0408 },
    { n: 7, fecha: "2026-12-10", riesgo: 0.1474, cartera: 33.2517, cierre: "2026-12-11", rentabilidad: -1.0000, aportacion: -0.1476 },
    { n: 8, fecha: "2026-12-14", riesgo: 0.1271, cartera: 26.0750, cierre: "2026-12-14", rentabilidad: -0.0722, aportacion: -0.0092 },
    { n: 9, fecha: "2026-12-16", riesgo: 0.0884, cartera: 25.8257, cierre: "2026-12-17", rentabilidad: -0.1047, aportacion: -0.0093 },
    { n: 10, fecha: "2026-12-17", riesgo: 0.1306, cartera: 24.7605, cierre: "2026-12-18", rentabilidad: -0.1654, aportacion: -0.0217 },
    { n: 11, fecha: "2026-12-17", riesgo: 0.0914, cartera: 24.7605, cierre: "2026-12-18", rentabilidad: 1.4514, aportacion: 0.1338 }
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
    { fecha: "2026-12-14", valor: 2682.5713, indice: 704.03 },
    { fecha: "2026-12-15", valor: 2682.5713, indice: 692.57 },
    { fecha: "2026-12-16", valor: 2576.0484, indice: 700.95 },
    { fecha: "2026-12-17", valor: 2644.4892, indice: 713.41 },
    { fecha: "2026-12-18", valor: 2946.3932, indice: 728.44 }
  ]
};
