/* Cartera pública. Se actualiza A MANO cuando quieras (no hace falta todos los días).
   Sólo se publica la rentabilidad: no hay posiciones, instrumentos ni operaciones.

   valores: el valor de la cartera en cada fecha (en base 100 o en dinero, da igual: sólo se publican porcentajes).
            La rentabilidad acumulada y la variación del día se calculan solas a partir de esta lista.
            Si metes o sacas dinero de la cuenta, no apuntes el saldo (contaría como ganancia o pérdida):
            apunta el valor en base 100 (valor liquidativo por participación).
   indice:  (opcional) el valor del índice de referencia en esas mismas fechas, para compararte.

   Ejemplo:
   inicio: "2026-12-15",
   valores: [
     { fecha: "2026-12-15", valor: 100.00, indice: 6050.2 },
     { fecha: "2026-12-16", valor: 101.20, indice: 6071.9 }
   ]
*/
window.CARTERA = {
  nombre: "Cartera Groba",
  dinero: "simulado",        // "real" o "simulado" (se muestra en la página)
  indiceNombre: "S&P 500",
  inicio: "",
  valores: []
};
