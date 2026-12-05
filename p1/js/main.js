/* ==========================================================================
   Navaja & Co. — Barbería · Interacciones
   Navegación, animaciones de scroll, filtros, contadores y formulario de reservas
   ========================================================================== */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  /* ---------- Configuración del negocio ---------- */
  var CONFIG = {
    whatsapp: "573105550123",              // Número de WhatsApp sin "+" ni espacios
    email: "reservas@navajayco.com",
    // Si usas Formspree, Getform o tu propio backend, pega aquí la URL del endpoint.
    // Si queda vacío, el formulario abrirá WhatsApp / correo con los datos.
    formEndpoint: "",
    // Horario por día (0 = domingo ... 6 = sábado). null = cerrado.
    hours: {
      0: ["10:00", "16:00"],
      1: ["09:00", "20:00"],
      2: ["09:00", "20:00"],
      3: ["09:00", "20:00"],
      4: ["09:00", "20:00"],
      5: ["09:00", "20:00"],
      6: ["08:00", "20:00"]
    },
    slotMinutes: 30
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Header sticky + menú móvil ---------- */
  var header = $(".site-header");
  var toggle = $(".nav__toggle");
  var fab = $(".fab");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    if (fab) fab.classList.toggle("is-visible", y > 520);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    document.body.classList.remove("nav-open");
    if (toggle) { toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Abrir menú"); }
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
    $$(".nav__menu a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1024) closeMenu(); });
  }

  /* ---------- Aparición suave en scroll ---------- */
  var revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Contadores animados ---------- */
  var counters = $$("[data-count]");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = (el.getAttribute("data-count").split(".")[1] || "").length;
    if (reduceMotion) { el.textContent = target.toLocaleString("es-CO", { minimumFractionDigits: decimals }); return; }
    var start = null, duration = 1600;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toLocaleString("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && "IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCount(entry.target); co.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Filtro de catálogo ---------- */
  var filterBtns = $$(".filter-btn");
  var items = $$(".catalog-item");
  function applyFilter(cat) {
    var shown = 0;
    filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === cat)); });
    items.forEach(function (item) {
      var match = cat === "todos" || item.dataset.category === cat;
      item.classList.toggle("is-hidden", !match);
      if (match) {
        shown++;
        item.classList.add("is-entering");
        requestAnimationFrame(function () { requestAnimationFrame(function () { item.classList.remove("is-entering"); }); });
      }
    });
    var empty = $(".catalog-empty");
    if (empty) empty.style.display = shown ? "none" : "block";
  }
  if (filterBtns.length) {
    filterBtns.forEach(function (btn) {
      var count = btn.dataset.filter === "todos" ? items.length : items.filter(function (i) { return i.dataset.category === btn.dataset.filter; }).length;
      var c = btn.querySelector(".count"); if (c) c.textContent = count;
      btn.addEventListener("click", function () {
        applyFilter(btn.dataset.filter);
        if (history.replaceState) history.replaceState(null, "", btn.dataset.filter === "todos" ? location.pathname : "#" + btn.dataset.filter);
      });
    });
    var initial = location.hash.replace("#", "");
    if (initial && filterBtns.some(function (b) { return b.dataset.filter === initial; })) applyFilter(initial);
  }

  /* ---------- Horario: resaltar el día actual ---------- */
  var today = new Date().getDay();
  $$(".hours tr[data-day]").forEach(function (tr) {
    if (tr.dataset.day.split(",").indexOf(String(today)) !== -1) tr.classList.add("is-today");
  });

  /* ---------- Formulario de reservas y contacto ---------- */
  var form = $("#contact-form");
  if (!form) return;

  var tabs = $$(".tab", form.parentNode);
  var modeInput = $("#motivo");
  var dateInput = $("#fecha");
  var timeSelect = $("#hora");
  var serviceSelect = $("#servicio");
  var success = $(".form-success");
  var submitBtn = form.querySelector("button[type=submit]");
  var submitLabel = submitBtn ? submitBtn.querySelector("span") : null;

  function setMode(mode) {
    modeInput.value = mode;
    form.classList.toggle("mode-message", mode === "consulta");
    tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.mode === mode)); });
    if (submitLabel) submitLabel.textContent = mode === "consulta" ? "Enviar mensaje" : "Solicitar reserva";
    $$(".booking-only .input", form).forEach(function (i) {
      if (i.dataset.required === "booking") i.required = mode !== "consulta";
    });
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { setMode(t.dataset.mode); }); });

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toISO(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function toMinutes(hhmm) { var p = hhmm.split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }

  var now = new Date();
  var max = new Date(); max.setDate(max.getDate() + 60);
  dateInput.min = toISO(now);
  dateInput.max = toISO(max);

  function fillSlots() {
    timeSelect.innerHTML = "";
    var placeholder = document.createElement("option");
    placeholder.value = ""; placeholder.textContent = dateInput.value ? "Selecciona una hora" : "Primero elige la fecha";
    timeSelect.appendChild(placeholder);
    if (!dateInput.value) { timeSelect.disabled = true; return; }
    var parts = dateInput.value.split("-");
    var d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    var range = CONFIG.hours[d.getDay()];
    if (!range) { placeholder.textContent = "Cerrado ese día"; timeSelect.disabled = true; return; }
    var isToday = toISO(d) === toISO(new Date());
    var nowMin = new Date().getHours() * 60 + new Date().getMinutes() + 60; // 1 h de anticipación
    var count = 0;
    for (var m = toMinutes(range[0]); m <= toMinutes(range[1]) - CONFIG.slotMinutes; m += CONFIG.slotMinutes) {
      if (isToday && m < nowMin) continue;
      var opt = document.createElement("option");
      opt.value = pad(Math.floor(m / 60)) + ":" + pad(m % 60);
      opt.textContent = opt.value;
      timeSelect.appendChild(opt); count++;
    }
    if (!count) placeholder.textContent = "Sin horarios disponibles hoy";
    timeSelect.disabled = !count;
  }
  dateInput.addEventListener("change", fillSlots);
  fillSlots();

  // Prefill desde la URL: contacto.html?servicio=corte-clasico&motivo=consulta
  var params = new URLSearchParams(location.search);
  if (params.get("servicio") && serviceSelect) {
    var opt = serviceSelect.querySelector('option[value="' + params.get("servicio") + '"]');
    if (opt) serviceSelect.value = opt.value;
  }
  setMode(params.get("motivo") === "consulta" ? "consulta" : "reserva");

  var validators = {
    nombre: function (v) { return v.trim().length >= 2 && v.trim().length <= 80 ? "" : "Escribe tu nombre (2 a 80 caracteres)."; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) && v.length <= 120 ? "" : "Ingresa un correo válido."; },
    telefono: function (v) {
      if (modeInput.value === "consulta" && !v.trim()) return "";
      return /^[+\d][\d\s()-]{6,19}$/.test(v.trim()) ? "" : "Ingresa un teléfono válido.";
    },
    servicio: function (v) { return modeInput.value === "consulta" || v ? "" : "Elige un servicio."; },
    fecha: function (v) {
      if (modeInput.value === "consulta") return "";
      if (!v) return "Elige una fecha.";
      if (v < dateInput.min || v > dateInput.max) return "Elige una fecha dentro de los próximos 60 días.";
      return "";
    },
    hora: function (v) { return modeInput.value === "consulta" || v ? "" : "Elige una hora disponible."; },
    mensaje: function (v) {
      var len = v.trim().length;
      if (modeInput.value === "consulta" && len < 10) return "Cuéntanos un poco más (mínimo 10 caracteres).";
      return len <= 1000 ? "" : "Máximo 1000 caracteres.";
    }
  };

  function validateField(name) {
    var input = form.elements[name];
    if (!input || !validators[name]) return true;
    var msg = validators[name](input.value || "");
    var field = input.closest(".field");
    var err = field ? field.querySelector(".field__error") : null;
    if (field) field.classList.toggle("has-error", !!msg);
    if (err) err.textContent = msg;
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }
  Object.keys(validators).forEach(function (name) {
    var input = form.elements[name];
    if (!input) return;
    input.addEventListener("blur", function () { validateField(name); });
    input.addEventListener("input", function () { if (input.closest(".field").classList.contains("has-error")) validateField(name); });
  });

  function optionText(select) { var o = select.options[select.selectedIndex]; return o && o.value ? o.textContent : ""; }
  function prettyDate(iso) {
    var p = iso.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.elements.website && form.elements.website.value) return; // honeypot anti-spam
    var ok = Object.keys(validators).map(validateField).every(Boolean);
    if (!ok) {
      var first = form.querySelector(".has-error .input");
      if (first) first.focus();
      return;
    }

    var isBooking = modeInput.value !== "consulta";
    var data = {
      motivo: isBooking ? "Reserva" : "Consulta",
      nombre: form.elements.nombre.value.trim(),
      email: form.elements.email.value.trim(),
      telefono: form.elements.telefono.value.trim(),
      servicio: isBooking ? optionText(serviceSelect) : "",
      barbero: isBooking ? optionText(form.elements.barbero) || "Sin preferencia" : "",
      fecha: isBooking ? prettyDate(form.elements.fecha.value) : "",
      hora: isBooking ? form.elements.hora.value : "",
      mensaje: form.elements.mensaje.value.trim()
    };

    var lines = isBooking
      ? ["Hola Navaja & Co., quiero reservar:", "• Servicio: " + data.servicio, "• Barbero: " + data.barbero, "• Fecha: " + data.fecha + " a las " + data.hora, "• Nombre: " + data.nombre, "• Teléfono: " + data.telefono]
      : ["Hola Navaja & Co., tengo una consulta:", data.mensaje, "— " + data.nombre + " (" + data.email + ")"];
    if (isBooking && data.mensaje) lines.push("• Nota: " + data.mensaje);
    var text = lines.join("\n");

    var waLink = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text);
    var mailLink = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent(data.motivo + " — " + data.nombre) + "&body=" + encodeURIComponent(text);

    function showSuccess() {
      $(".form-success__title").textContent = isBooking ? "¡Tu solicitud de cita está lista!" : "¡Gracias por escribirnos!";
      $(".form-success__text").textContent = isBooking
        ? "Confírmala por WhatsApp y te responderemos en minutos. También te enviaremos un recordatorio 2 horas antes."
        : "Responderemos a " + data.email + " en menos de 24 horas hábiles.";
      var summary = $(".summary");
      summary.innerHTML = "";
      var rows = isBooking
        ? [["Servicio", data.servicio], ["Barbero", data.barbero], ["Fecha", data.fecha], ["Hora", data.hora]]
        : [["Nombre", data.nombre], ["Correo", data.email]];
      rows.forEach(function (r) {
        var div = document.createElement("div");
        var dt = document.createElement("dt"); dt.textContent = r[0];
        var dd = document.createElement("dd"); dd.textContent = r[1];
        div.appendChild(dt); div.appendChild(dd); summary.appendChild(div);
      });
      $("#wa-confirm").href = waLink;
      $("#mail-confirm").href = mailLink;
      form.hidden = true;
      tabs.forEach(function (t) { t.parentNode.hidden = true; });
      success.classList.add("is-visible");
      success.setAttribute("tabindex", "-1");
      success.focus();
    }

    if (CONFIG.formEndpoint) {
      submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = "Enviando…";
      fetch(CONFIG.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) {
        if (!r.ok) throw new Error("Error " + r.status);
        showSuccess();
      }).catch(function () {
        alert("No pudimos enviar el formulario. Escríbenos por WhatsApp y te atendemos de inmediato.");
        window.open(waLink, "_blank", "noopener");
      }).finally(function () { submitBtn.disabled = false; setMode(modeInput.value); });
    } else {
      showSuccess();
    }
  });

  var resetBtn = $("#form-reset");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    form.reset(); form.hidden = false;
    tabs.forEach(function (t) { t.parentNode.hidden = false; });
    success.classList.remove("is-visible");
    $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    fillSlots(); setMode("reserva");
  });
})();
