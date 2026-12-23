# Insidetech SAS — Landing

Sitio institucional (insidetechsas.com). HTML estático, sin build, más una función de Vercel para el formulario.

- `index.html`: contenido
- `estilos.css`: paleta y diseño
- `js/pagina.js`: animaciones (GSAP + ScrollTrigger + Lenis, incluidas en `js/`)
- `js/palabra.js`: trazo de "INSIDETECH" que se recorta sobre las pantallas
- `img/`: panel de SoyTienda con datos de ejemplo, y portadas públicas de Mirá Que Lindo, AuxiKIT, Vero Olivari y Mona Beauty
- `api/consulta.js`: envía el formulario a hola@insidetechsas.com por Zoho. Necesita `SMTP_USER` y `SMTP_PASS` en Vercel
