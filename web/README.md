# Alter EGO · web

Abrir `index.html` (lleva a `entrar.html`). Hace falta conexión para cargar las fuentes de Google Fonts.

## Cómo está hecha
- Cada página contiene el **frame de Figma exportado en SVG** (página «Alta»), así que se ve igual que en el diseño. Las imágenes del diseño están en `img/fig/`.
- Encima del diseño hay una **capa HTML** (`.capa`) con los enlaces del prototipo de Figma, los campos de los formularios y los botones.
- `js/app.js` escala el lienzo a la ventana y programa los botones que en Figma no tenían conexión: cesta, cupones, pagar, diseña tu cosplay, formularios, favoritos y filtros. Los precios y textos variables se escriben encima del diseño con la misma tipografía.
- Los datos (cesta, cupón, pedidos, usuario) se guardan en `localStorage`.

## Páginas (frame de Figma)
entrar (entrar) · login (Iniciar sesion puerta) · crear_perfil (crear perfil) · portal (portal2) · portal_menu (portal+menu) · categorias (categorias2) · disena_tu_cosplay (disena_tu_cosplay2) · articulos_busqueda · articulo (articulo_busqueda) · cesta · pagar · pagado · cupones · ayuda_cliente · gestion_perfil · gestion_tienda (GESTION TIENDA) · gestion_turnos · almacen · proveedores (gestion de tienda - PROVEEDORES) · proveedor_armas

Las conexiones entre páginas son las del prototipo de Figma (ver `../PLAN.md`, sección 3b).
