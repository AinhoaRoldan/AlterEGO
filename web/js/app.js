/* ALTER EGO · comportamiento de la web
   Cada página contiene el frame de Figma (SVG) y una capa HTML con los enlaces del prototipo.
   Aquí se programan los botones que en Figma no tienen conexión (cesta, cupones, formularios…). */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var L = document.getElementById("lienzo");
  var SVG = $("svg.diseno", L);
  var CAPA = $(".capa", L);
  var page = document.body.className.replace("p-", "").trim();
  var FW = +L.dataset.w, FH = +L.dataset.h;
  var SY = FH / 1024 < 0.9 ? FH / 1024 : 1; /* los frames de Figma están achatados en vertical */

  /* ---------- escala del lienzo a la ventana ---------- */
  function fit() {
    var s = Math.min(innerWidth / FW, innerHeight / FH);
    L.style.transform = "scale(" + s + ")";
    L.style.left = (innerWidth - FW * s) / 2 + "px";
    L.style.top = (innerHeight - FH * s) / 2 + "px";
    L.classList.add("listo");
  }
  addEventListener("resize", fit); fit();

  /* ---------- utilidades ---------- */
  var nf = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function eur(v) { return nf.format(v) + " €"; }
  function store(k, v) {
    if (v === undefined) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    localStorage.setItem(k, JSON.stringify(v));
  }
  function byId(id) { return document.getElementById(id); }

  /* Sustituye un texto del diseño (trazo vectorial) por un texto real con el mismo tamaño y posición.
     o.font: "c" Cinzel (mayúsculas/cifras) | "g" Cormorant cursiva; o.anchor: start|middle|end */
  function put(id, txt, o) {
    var el = typeof id === "string" ? byId(id) : id; if (!el) return;
    o = o || {};
    var t = el.__t;
    if (!t) {
      var b = el.getBBox();
      var cinzel = (o.font || "c") === "c";
      var ratio = cinzel ? 0.7 : (o.ratio || 0.62);
      var fs = o.size || b.height / (ratio * SY);
      var x = o.anchor === "middle" ? b.x + b.width / 2 : o.anchor === "end" ? b.x + b.width : b.x;
      var y = b.y + b.height + (o.dy || 0);
      t = document.createElementNS(NS, "text");
      t.setAttribute("transform", "translate(" + x + " " + y + ") scale(1 " + SY + ")");
      t.setAttribute("text-anchor", o.anchor || "start");
      t.setAttribute("fill", o.color || el.getAttribute("fill") || "#2A1606");
      t.setAttribute("font-size", fs.toFixed(2));
      t.setAttribute("font-family", cinzel ? "Cinzel, serif" : "'Cormorant Garamond', serif");
      t.setAttribute("font-weight", "700");
      if (!cinzel) t.setAttribute("font-style", "italic");
      el.parentNode.insertBefore(t, el.nextSibling);
      el.style.visibility = "hidden";
      el.__t = t;
    }
    t.textContent = txt;
  }

  var aviso = document.createElement("div"); aviso.className = "aviso"; aviso.setAttribute("role", "status"); L.appendChild(aviso);
  var tav;
  function toast(m) { aviso.textContent = m; aviso.classList.add("ver"); clearTimeout(tav); tav = setTimeout(function () { aviso.classList.remove("ver"); }, 2400); }

  var mf = document.createElement("div"); mf.className = "modal-fondo";
  mf.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><h2 id="m-t"></h2><div id="m-c"></div><button type="button" id="m-b">ACEPTAR</button></div>';
  L.appendChild(mf);
  var modalDestino = null;
  function modal(t, lines, boton, destino) {
    modalDestino = destino || null; $("#m-b").textContent = boton || "ACEPTAR";
    $("#m-t").textContent = t;
    $("#m-c").innerHTML = lines.map(function (x) { return "<p" + (x.cod ? ' class="codigo"' : "") + ">" + (x.t || x) + "</p>"; }).join("");
    mf.classList.add("abierto"); $("#m-b").focus();
  }
  $("#m-b").onclick = function () { mf.classList.remove("abierto"); if (modalDestino) location.href = modalDestino; };
  mf.onclick = function (e) { if (e.target === mf) mf.classList.remove("abierto"); };

  function box(x, y, w, h, cls) { var d = document.createElement("div"); d.className = cls || "marca"; d.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px"; CAPA.appendChild(d); return d; }
  function hotRect(a) { return [a.offsetLeft, a.offsetTop, a.offsetWidth, a.offsetHeight]; }
  function place(m, r, pad) { pad = pad || 0; m.style.left = r[0] - pad + "px"; m.style.top = r[1] - pad + "px"; m.style.width = r[2] + 2 * pad + "px"; m.style.height = r[3] + 2 * pad + "px"; }

  /* ---------- catálogo y cesta ---------- */
  var CATALOGO = [["Camiseta Akatsuki", 29.95], ["Kunai Naruto", 12.95], ["Botas ninja", 44.90], ["Banda Konoha", 9.95], ["Pergamino de jutsus", 14.50], ["Colgante de Itachi", 19.90], ["Camiseta Uchiha", 27.95], ["Katana de Sasuke", 59.90], ["Sandalias shinobi", 27.50]];
  function cart() {
    var c = store("ae_cart");
    if (!c) { c = [{ name: "Camiseta Akatsuki", price: 29.95, q: 1 }, { name: "Katana de Sasuke", price: 59.90, q: 1 }, { name: "Botas ninja", price: 44.90, q: 1 }]; store("ae_cart", c); }
    return c;
  }
  function addItem(name, price) { var c = cart(), f = c.filter(function (i) { return i.name === name; })[0]; if (f) f.q++; else c.push({ name: name, price: price, q: 1 }); store("ae_cart", c); pintaContador(); }
  function delItem(name) { var c = cart(), f = c.filter(function (i) { return i.name === name; })[0]; if (!f) return false; f.q--; store("ae_cart", c.filter(function (i) { return i.q > 0; })); pintaContador(); return true; }
  function qty(name) { var f = cart().filter(function (i) { return i.name === name; })[0]; return f ? f.q : 0; }
  function subtotal() { return cart().reduce(function (s, i) { return s + i.price * i.q; }, 0); }
  function descuento() { var c = store("ae_cupon_aplicado"); return c ? c.t : 0; }
  function total() { return subtotal() * (1 - descuento() / 100); }

  function unidades() { return cart().reduce(function (s, i) { return s + i.q; }, 0); }
  function pintaContador() {
    var a = $('.capa a[aria-label="Cesta"]'); if (!a) return;
    var b = byId("contador-cesta");
    if (!b) { var r = hotRect(a); b = document.createElement("div"); b.className = "insignia cesta"; b.id = "contador-cesta"; b.style.left = r[0] + r[2] - 20 + "px"; b.style.top = r[1] + "px"; CAPA.appendChild(b); }
    var n = unidades(); b.textContent = n; b.style.display = n ? "block" : "none"; b.title = n + " artículos en la cesta";
  }

  /* ---------- acciones ---------- */
  var A = {};

  /* login */
  A.login = function () {
    var u = byId("in-usuario"), c = byId("in-clave");
    if (!u.value.trim() || !c.value) { toast("ESCRIBE TU NOMBRE Y TU CLAVE"); (u.value.trim() ? c : u).focus(); return; }
    store("ae_user", u.value.trim()); location.href = "portal.html";
  };
  A.invitado = function () { store("ae_user", "Invitade"); location.href = "portal.html"; };
  A.olvide = function () { modal("RECUPERAR CLAVE", ["Escríbenos a soporte@alterego.es", "y el gremio te enviará una clave nueva."]); };

  /* crear perfil */
  var reglas = false, avatar = store("ae_avatar");
  A.reglas = function (el) {
    reglas = !reglas;
    var t = byId("tic-reglas"); if (!t) { var r = hotRect(el); t = box(r[0] + 4, r[1] + 3, 16, 16, "tic"); t.id = "tic-reglas"; t.textContent = "✓"; }
    t.style.display = reglas ? "block" : "none";
  };
  A.avatar = function (el) {
    avatar = el.dataset.i; store("ae_avatar", avatar);
    var m = byId("marca-avatar");
    if (!m) { m = box(0, 0, 0, 0); m.id = "marca-avatar"; m.style.borderRadius = "50%"; }
    place(m, hotRect(el), 2);
  };
  A.medidas = function () {
    var ks = ["alt", "pec", "cin", "cad", "cal"];
    var ok = ks.every(function (k) { var v = byId("in-m-" + k).value.replace(",", "."); return v !== "" && !isNaN(v) && +v > 0; });
    if (!ok) { toast("ESCRIBE TODAS LAS MEDIDAS EN NÚMEROS"); return; }
    store("ae_medidas", ks.map(function (k) { return byId("in-m-" + k).value; })); toast("MEDIDAS ACTUALIZADAS");
  };
  A.crear = function () {
    var g = function (n) { return byId("in-" + n).value.trim(); };
    if (!g("nombre") || !g("alias") || !g("correo") || !g("clave") || !g("direccion")) { toast("RELLENA TODOS LOS CAMPOS DEL LIBRO"); return; }
    if (!/^\S+@\S+\.\S+$/.test(g("correo"))) { toast("EL CORREO NO ES VÁLIDO"); return; }
    if (g("clave") !== g("clave2")) { toast("LAS CLAVES NO COINCIDEN"); return; }
    if (!reglas) { toast("ACEPTA LAS REGLAS DEL GREMIO"); return; }
    store("ae_user", g("alias")); toast("¡BIENVENIDE AL GREMIO, " + g("alias").toUpperCase() + "!");
    setTimeout(function () { location.href = "portal.html"; }, 1300);
  };

  /* portal */
  A.buscar = function () { var q = (byId("in-q") || {}).value || ""; location.href = "articulos_busqueda.html" + (q.trim() ? "?q=" + encodeURIComponent(q.trim()) : ""); };
  var favs = store("ae_favs") || {};
  /* Corazones: el contorno es una imagen y el relleno rojo es el grupo "RELLERO CORAZON" del diseño.
     Favorito = relleno visible; los corazones que no lo tienen reciben una copia. */
  function dentro(b, r) { var cx = b.x + b.width / 2, cy = b.y + b.height / 2; return cx > r[0] - 6 && cx < r[0] + r[2] + 6 && cy > r[1] - 6 && cy < r[1] + r[3] + 6; }
  var PLANTILLA = $$("g", SVG).filter(function (g) { return /^RELLERO CORAZON/.test(g.id); })[0];
  function rellenos(el) {
    if (el.__f) return el.__f;
    var r = hotRect(el), fs = [], contorno = null;
    $$("g", SVG).forEach(function (g) { if (/^RELLERO CORAZON/.test(g.id) && dentro(g.getBBox(), r)) fs.push(g); });
    $$("rect", SVG).forEach(function (p) { if (p.closest("defs") || !/url\(/.test(p.getAttribute("fill") || "")) return; var b = p.getBBox(); if (b.width >= 15 && b.width <= 60 && dentro(b, r)) contorno = p; });
    if (!fs.length && PLANTILLA && contorno) {
      var cb = contorno.getBBox(), pr = null;
      $$("rect", PLANTILLA.parentNode).forEach(function (q) { if (!pr && /url\(/.test(q.getAttribute("fill") || "")) pr = q.getBBox(); });
      var tb = PLANTILLA.getBBox();
      var ox = pr ? cb.x - pr.x : cb.x + cb.width / 2 - (tb.x + tb.width / 2);
      var oy = pr ? cb.y - pr.y : cb.y + cb.height / 2 - (tb.y + tb.height / 2);
      var c = PLANTILLA.cloneNode(true); c.removeAttribute("id"); c.setAttribute("transform", "translate(" + ox + " " + oy + ")");
      contorno.parentNode.insertBefore(c, contorno); fs.push(c);
    }
    el.__f = fs; return fs;
  }
  function pintaFav(el) {
    var k = el.dataset.k, fs = rellenos(el);
    if (favs[k] === undefined) favs[k] = fs.some(function (g) { return g.id; });
    fs.forEach(function (g) { g.style.display = favs[k] ? "" : "none"; });
  }
  A.fav = function (el) { var k = el.dataset.k; favs[k] = !favs[k]; store("ae_favs", favs); pintaFav(el); toast(favs[k] ? "AÑADIDO A FAVORITOS" : "QUITADO DE FAVORITOS"); };
  var filtros = {};
  A.filtro = function (el) {
    var n = el.dataset.n, g = byId("Filtro-" + n); if (!g) return;
    var ps = $$("path", g), check = ps.length > 2 ? ps[1] : null;
    if (filtros[n] === undefined) filtros[n] = !!check;
    filtros[n] = !filtros[n];
    if (check) check.style.visibility = filtros[n] ? "visible" : "hidden";
    else {
      var t = byId("tic-" + n), r = hotRect(el);
      if (!t) { t = box(r[0] + 4, r[1] + 2, 14, 14, "tic"); t.id = "tic-" + n; t.textContent = "✓"; t.style.fontSize = "12px"; }
      t.style.display = filtros[n] ? "block" : "none";
    }
  };

  /* búsqueda */
  var S_BUSQ = { n: ["Vector_10", "Vector_21", "Vector_32", "Vector_43", "Vector_54", "Vector_65", "Vector_76", "Vector_87", "Vector_98"], p: ["Vector_13", "Vector_24", "Vector_35", "Vector_46", "Vector_57", "Vector_68", "Vector_79", "Vector_90", "Vector_101"] };
  function badge(i) {
    var q = qty(CATALOGO[i][0]), id = "b" + i, b = byId(id);
    if (!b) { var r = hotRect($('[data-act="del"][data-i="' + i + '"]')); b = document.createElement("div"); b.className = "insignia"; b.id = id; b.style.left = r[0] + 30 + "px"; b.style.top = r[1] - 12 + "px"; CAPA.appendChild(b); }
    b.textContent = q; b.style.display = q ? "block" : "none";
  }
  A.add = function (el) { var p = CATALOGO[+el.dataset.i]; addItem(p[0], p[1]); badge(+el.dataset.i); toast("AÑADIDO · " + p[0].toUpperCase() + " · " + unidades() + " EN LA CESTA"); };
  A.del = function (el) { var p = CATALOGO[+el.dataset.i]; toast(delItem(p[0]) ? "QUITADO · " + p[0].toUpperCase() + " · " + unidades() + " EN LA CESTA" : "NO ESTÁ EN LA CESTA"); badge(+el.dataset.i); };

  /* artículo */
  var TAM = [["12 cm", 7.95], ["15 cm", 9.95], ["18 cm", 12.95], ["22 cm", 15.95]], tam = 2, foto = 0;
  function pintaTam() {
    put("Vector_58", eur(TAM[tam][1]), { anchor: "end", color: "#7A1218" });
    put("Vector_65", TAM[tam][0].toUpperCase(), { color: "#2A1606" });
    var m = byId("marca-tam");
    if (!m) { m = box(0, 0, 0, 0); m.id = "marca-tam"; }
    place(m, hotRect($('[data-act="tam"][data-i="' + tam + '"]')), 2);
  }
  A.tam = function (el) { tam = +el.dataset.i; pintaTam(); };
  A.addart = function () { var n = "Kunai Naruto " + TAM[tam][0]; addItem(n, TAM[tam][1]); toast("AÑADIDO · " + n.toUpperCase() + " · " + unidades() + " EN LA CESTA"); };
  A.foto = function () {
    foto = (foto + 1) % 3; var f = byId("Foto-Producto");
    if (f) f.style.filter = ["none", "hue-rotate(25deg) brightness(1.15)", "hue-rotate(-35deg) brightness(.9)"][foto];
    toast("FOTO " + (foto + 1) + " DE 3");
  };

  /* cesta */
  var S_CESTA = { n: [["Vector_9", "Vector_10"], ["Vector_24", "Vector_25"], ["Vector_39", "Vector_40"]], p: ["Vector_19", "Vector_34", "Vector_49"], t: "Vector_53" };
  function pintaCesta() {
    var c = cart();
    [0, 1, 2].forEach(function (i) {
      var it = c[i], fila = byId("Fila-" + (i + 1));
      if (it) {
        var w = it.name.split(" "), l1 = w.shift(), l2 = w.join(" ") + (it.q > 1 ? " ×" + it.q : "");
        if (!w.length && it.q > 1) l2 = "×" + it.q;
        put(S_CESTA.n[i][0], l1, { font: "g", color: "#3A2410" });
        put(S_CESTA.n[i][1], l2 || " ", { font: "g", color: "#3A2410", ratio: 0.8 });
        put(S_CESTA.p[i], eur(it.price * it.q), { anchor: "middle", color: "#7A1218" });
        fila.style.opacity = 1;
      } else {
        put(S_CESTA.n[i][0], "Hueco libre", { font: "g", color: "#3A2410" });
        put(S_CESTA.n[i][1], " ", { font: "g", ratio: 0.8 });
        put(S_CESTA.p[i], eur(0), { anchor: "middle", color: "#7A1218" });
        fila.style.opacity = 0.45;
      }
    });
    put(S_CESTA.t, eur(total()), { anchor: "end", color: "#ECD10B" });
  }
  A["cesta-add"] = function (el) { var it = cart()[el.dataset.n - 1]; if (!it) { toast("HUECO LIBRE · AÑADE ARTÍCULOS DESDE EL BUSCADOR"); return; } addItem(it.name, it.price); pintaCesta(); };
  A["cesta-del"] = function (el) { var it = cart()[el.dataset.n - 1]; if (!it) return; delItem(it.name); pintaCesta(); };
  A.comprar = function () { if (!cart().length) { toast("TU CESTA ESTÁ VACÍA"); return; } location.href = "pagar.html"; };

  /* pagar */
  function pintaPagar() {
    put("Vector_25", eur(total()), { anchor: "end", color: "#7A1218" });
    var c = store("ae_cupon_aplicado"); if (c) put("Vector_19", "CUPÓN −" + c.t + " %", { anchor: "middle", color: "#150F03" });
  }
  A.cupon = function () {
    var c = store("ae_cupon");
    if (!c) { toast("AÚN NO TIENES CUPÓN · GENÉRALO EN CUPONES"); setTimeout(function () { location.href = "cupones.html"; }, 1400); return; }
    store("ae_cupon_aplicado", c); pintaPagar(); toast("CUPÓN " + c.code + " APLICADO");
  };
  A.pagar = function () {
    var m = byId("in-metodo").value, d = byId("in-direccion").value.trim();
    if (!m) { toast("ELIGE UN MÉTODO DE PAGO"); byId("in-metodo").focus(); return; }
    if (!d) { toast("ESCRIBE TU DIRECCIÓN O PUNTO DE RECOGIDA"); byId("in-direccion").focus(); return; }
    if (!cart().length) { toast("TU CESTA ESTÁ VACÍA"); return; }
    var o = store("ae_orders") || [];
    o.unshift({ n: String(10000 + Math.floor(Math.random() * 90000)), f: new Date().toLocaleDateString("es-ES"), t: total(), items: cart(), m: m, d: d });
    store("ae_orders", o); store("ae_ultimo", o[0]); store("ae_cart", []); localStorage.removeItem("ae_cupon_aplicado");
    location.href = "pagado.html";
  };

  /* cupones */
  var pct = [0, 0, 0];
  function pintaCup() {
    ["Vector_24", "Vector_37", "Vector_50"].forEach(function (id, i) { put(id, pct[i] + " % REBAJA", { anchor: "middle", color: "#2A1606" }); });
    put("Vector_56", Math.min(50, pct[0] + pct[1] + pct[2]) + " %", { anchor: "middle", color: "#7A1218" });
  }
  A["cup-add"] = function (el) { var n = el.dataset.n - 1; if (pct[n] >= 30) { toast("MÁXIMO 30 % POR PRODUCTO"); return; } pct[n] += 5; pintaCup(); };
  A["cup-del"] = function (el) { var n = el.dataset.n - 1; if (pct[n] > 0) pct[n] -= 5; pintaCup(); };
  A.generar = function () {
    var t = Math.min(50, pct[0] + pct[1] + pct[2]);
    if (!t) { toast("AÑADE ALGÚN % DE REBAJA"); return; }
    var code = "AE-" + Math.random().toString(36).slice(2, 7).toUpperCase() + "-" + t;
    store("ae_cupon", { code: code, t: t }); store("ae_cupon_aplicado", { code: code, t: t });
    modal("CUPÓN GENERADO", [{ t: code, cod: 1 }, "Descuento del " + t + " % aplicado a tu compra."], "IR A PAGAR", "pagar.html");
  };

  /* ayuda al cliente */
  var FAQ = [["¿Cómo puedo devolver un pedido?", "Tienes 14 días desde la entrega. Indica el código de tu pedido y te enviaremos la etiqueta de devolución."], ["¿Cuánto tarda en llegar mi envío?", "Entre 10 y 15 días laborables desde la confirmación del pago."], ["¿Puedo cambiar un artículo?", "Sí, dentro de los 14 días posteriores a la entrega, si está sin usar."], ["¿Cómo uso un cupón de descuento?", "Genera tu cupón en el formulario y pulsa «Aplicar cupón» al pagar."], ["¿Qué hago si el producto llega dañado?", "Escríbenos con el código del pedido y una foto: lo reponemos sin coste."]];
  A.faq = function (el) { var f = FAQ[el.dataset.n - 1]; modal(f[0].toUpperCase(), [f[1]]); };
  A.contacto = function () { modal("CONTACTO", ["soporte@alterego.es", "900 123 456 · L–V de 10:00 a 20:00"]); };
  A.pedido = function (el) {
    var o = (store("ae_orders") || [])[el.dataset.n - 1];
    if (!o) { modal("PEDIDO AE-1234", ["Pedido de ejemplo.", "Haz una compra para verla en tu historial."]); return; }
    modal("PEDIDO " + o.n, [o.f + " · " + eur(o.t)].concat(o.items.map(function (i) { return i.q + " × " + i.name; })));
  };
  function pintaHistorial() {
    var o = store("ae_orders") || [];
    [["Vector_44", "Vector_45"], ["Vector_49", "Vector_50"], ["Vector_54", "Vector_55"]].forEach(function (ids, i) {
      if (o[i]) { put(ids[0], "Pedido " + o[i].n, { font: "g", color: "#3A2610" }); put(ids[1], o[i].f + " · " + eur(o[i].t), { font: "g", color: "#3A2610" }); }
    });
  }

  /* almacén */
  A["alm-add"] = function () { modal("NUEVO ARTÍCULO", ["El artículo se ha registrado en el almacén.", "Completa precio, lugar y cantidad en su ficha."]); };

  /* diseña tu cosplay */
  var ARM = [["Casco", 49.9], ["Espada", 79.9], ["Capa", 54], ["Pantalón", 39.9], ["Botas", 44.9], ["Escudo", 35], ["Guantes", 19.9], ["Cinturón", 15], ["Peto", 89]];
  var eq = [];
  function pintaDis() {
    var t = eq.reduce(function (s, i) { return s + ARM[i][1]; }, 0);
    var el = $$("#Precio-Total text", SVG)[1]; if (el) { var ts = $("tspan", el); (ts || el).textContent = (t < 100 ? "0" : "") + nf.format(t) + " €"; }
    for (var i = 0; i < 9; i++) {
      var m = byId("eq" + i);
      if (eq.indexOf(i) >= 0) { if (!m) { m = box(0, 0, 0, 0); m.id = "eq" + i; place(m, hotRect($('[data-act="equip"][data-i="' + i + '"]'))); } m.style.display = "block"; }
      else if (m) m.style.display = "none";
    }
    for (var j = 0; j < 6; j++) {
      var lab = byId("of" + j);
      if (!lab) { var r2 = hotRect($('[data-act="quitar-outfit"][data-i="' + j + '"]')); lab = box(r2[0], r2[1] + r2[3] - 15, r2[2], 15, "dato"); lab.id = "of" + j; lab.style.cssText += ";font:600 9px/15px Cinzel,serif;color:#F6E27A;text-align:center;background:rgba(0,0,0,.7)"; }
      lab.textContent = eq[j] !== undefined ? ARM[eq[j]][0].toUpperCase() : "";
      lab.style.display = eq[j] !== undefined ? "block" : "none";
    }
  }
  A.equip = function (el) {
    var i = +el.dataset.i, k = eq.indexOf(i);
    if (k >= 0) { eq.splice(k, 1); toast("QUITADO: " + ARM[i][0].toUpperCase()); }
    else { if (eq.length >= 6) { toast("EL OUTFIT ESTÁ COMPLETO"); return; } eq.push(i); toast("EQUIPADO: " + ARM[i][0].toUpperCase()); }
    pintaDis();
  };
  A["quitar-outfit"] = function (el) { var j = +el.dataset.i; if (eq[j] === undefined) return; toast("QUITADO: " + ARM[eq[j]][0].toUpperCase()); eq.splice(j, 1); pintaDis(); };
  A.dcat = function (el) { toast("MOSTRANDO " + el.dataset.n + " EN EL ARMARIO"); };
  A.dcompleto = function () { eq = [0, 2, 3, 4, 8, 1]; pintaDis(); toast("COSPLAY COMPLETO EQUIPADO"); };
  A["dis-cesta"] = function () { if (!eq.length) { toast("EQUIPA AL MENOS UNA PRENDA"); return; } eq.forEach(function (i) { addItem(ARM[i][0], ARM[i][1]); }); location.href = "cesta.html"; };

  /* ---------- la sección actual no se recarga ---------- */
  var actual = location.pathname.split("/").pop() || "index.html";
  $$(".capa a[href]").forEach(function (a) {
    if (a.getAttribute("href") === actual) { a.setAttribute("aria-current", "page"); a.addEventListener("click", function (e) { e.preventDefault(); }); }
  });

  /* ---------- delegación de clics y teclado ---------- */
  L.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]"); if (!t) return;
    var f = A[t.dataset.act]; if (!f) return;
    e.preventDefault(); f(t);
  });
  L.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (page === "login") A.login();
    if ((page === "portal" || page === "portal_menu") && e.target.id === "in-q") A.buscar();
  });
  /* los campos ocultan el texto de ejemplo del diseño mientras tienen contenido */
  $$(".campo[data-hide]").forEach(function (c) {
    var h = c.dataset.hide; if (!h) return;
    var el = byId(h); if (!el) return;
    var upd = function () { el.style.visibility = c.value ? "hidden" : "visible"; };
    c.addEventListener("input", upd); upd();
  });

  /* ---------- inicio por página ---------- */
  pintaContador();
  if (page === "login") { var u = store("ae_user"); if (u && u !== "Invitade") { byId("in-usuario").value = u; byId("in-usuario").dispatchEvent(new Event("input")); } }
  if (page === "portal" || page === "portal_menu" || page === "articulos_busqueda") $$('[data-act="fav"]').forEach(pintaFav);
  if (page === "articulos_busqueda") {
    for (var i = 0; i < 9; i++) {
      put(S_BUSQ.n[i], CATALOGO[i][0], { font: "g", color: "#F6E27A" });
      put(S_BUSQ.p[i], eur(CATALOGO[i][1]), { anchor: "end", color: "#7A1218" });
      badge(i);
    }
  }
  if (page === "articulo") pintaTam();
  if (page === "cesta") pintaCesta();
  if (page === "pagar") {
    pintaPagar();
    var sel = byId("in-metodo");
    sel.addEventListener("change", function () { put("Vector_9", sel.value || "Método de pago", { font: "g", color: "#2A1606" }); });
  }
  if (page === "cupones") pintaCup();
  if (page === "ayuda_cliente") pintaHistorial();
  if (page === "crear_perfil" && avatar !== null) { var av = $('[data-act="avatar"][data-i="' + avatar + '"]'); if (av) A.avatar(av); }
  if (page === "pagado") {
    var o = store("ae_ultimo");
    if (o) $$("text", SVG).forEach(function (t) { if (/^\s*N\S*\s*pedido/i.test(t.textContent)) { var ts = $("tspan", t); (ts || t).textContent = "Nº pedido: " + o.n; } });
  }
})();
