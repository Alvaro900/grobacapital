# Groba Capital · web

Web estática (HTML + CSS + JS, sin compilar) pensada para GitHub Pages con el dominio grobacapital.com.
Nada se actualiza solo: todo se cambia a mano.

| Qué quieres hacer | Qué archivo tocar |
|---|---|
| Publicar un informe | Copia `informes/_plantilla.html` como `informes/AAAA-MM-DD-ticker.html`, escríbelo y añade una entrada arriba del todo en `datos/informes.js` |
| Actualizar la cartera | Añade una línea `{ fecha, valor, indice }` en `datos/cartera.js` (y cambia posiciones/cerradas si quieres) |
| Correo e Instagram | `datos/config.js` |
| Aviso legal | `aviso-legal.html` (rellena titular, NIF, domicilio y correo antes de publicar) |

Para verla en local basta con abrir `index.html` en el navegador.
