# Navaja & Co. — Sitio web de barbería (HTML/CSS/JS puro)

Sitio de 5 páginas, responsive y sin dependencias. Abre `index.html` en tu navegador o súbelo a cualquier hosting estático (Netlify, Vercel, GitHub Pages, cPanel…).

## Estructura
```
index.html        Inicio
nosotros.html     Historia, misión, visión, valores, equipo y cifras
productos.html    Catálogo de servicios y productos con filtro por categoría
clientes.html     Testimonios, logos de aliados y casos de éxito
contacto.html     Formulario de reserva/contacto, datos, horario, mapa y redes
css/styles.css    Estilos (variables de diseño al inicio del archivo)
js/main.js        Menú móvil, animaciones, filtros y formulario
img/              Imágenes y favicon
robots.txt, sitemap.xml
```

## Personalizar
- **Colores y tipografías:** edita las variables en `:root` al inicio de `css/styles.css`.
- **WhatsApp, correo y horario de reservas:** edita el objeto `CONFIG` al inicio de `js/main.js`.
- **Enviar el formulario a tu correo automáticamente:** crea un formulario gratuito en
  Formspree (https://formspree.io) y pega la URL en `CONFIG.formEndpoint`. Si lo dejas vacío,
  el cliente confirma su reserva por WhatsApp o correo con todos los datos ya escritos.
- **Dominio:** reemplaza `https://www.navajayco.com` en las etiquetas `canonical`/`og:` de cada página y en `sitemap.xml`.
- **Mapa:** cambia las coordenadas `q=4.6697,-74.0532` del `iframe` en `contacto.html`.

Los textos, nombres, cifras, teléfono y dirección son de ejemplo: reemplázalos por los datos reales de tu barbería.
