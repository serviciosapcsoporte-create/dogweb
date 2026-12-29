/* DOGWEB - Motor de una sola herramienta para las landings /herramientas/*.html
   Depende de assets/tools-data.js (window.DW_TOOLS). */
(function () {
  'use strict';
  var D = window.DW_TOOLS;
  var host = document.querySelector('[data-tool-page]');
  if (!D || !host) return;

  var key = host.getAttribute('data-tool-page');
  var tool = D.TOOLS[key];
  if (!tool) return;

  var esc = D.esc, money = D.money, track = D.track || function () {};
  var form = document.getElementById('tp-form');
  var result = document.getElementById('tp-result');
  var status = document.getElementById('tp-status');
  var accessKeyEl = document.querySelector('#tp-tool input[name="access_key"]');
  var accessKey = accessKeyEl ? accessKeyEl.value : '';
  var webhook = host.getAttribute('data-webhook') || '';
  var values = {};
  var started = false;

  track('ViewContent', { content_type: 'tool', tool_id: key, tool_name: tool.title, page: location.pathname });

  function fieldHTML(f) {
    var id = 'tpf-' + f.name;
    var label = '<label for="' + id + '">' + esc(f.label) + '</label>';
    if (f.type === 'select') {
      var opts = '<option value="">Seleccione&hellip;</option>' + f.options.map(function (o) {
        return '<option value="' + esc(o) + '">' + esc(o) + '</option>';
      }).join('');
      return '<div class="dw-field">' + label + '<select id="' + id + '" name="' + esc(f.name + '" data-label="' + f.label) + '">' + opts + '</select></div>';
    }
    return '<div class="dw-field">' + label + '<input id="' + id + '" name="' + esc(f.name + '" data-label="' + f.label) + '" type="' + esc(f.type) + '" placeholder="' + esc(f.placeholder || '') + '"' + (f.type === 'number' ? ' min="0" step="any" inputmode="numeric"' : '') + '></div>';
  }

  form.innerHTML = tool.fields.map(fieldHTML).join('') +
    '<div class="tp-form-actions"><button class="dw-tool-submit" type="submit">Ver mi diagnóstico &rarr;</button>' +
    '<span class="tp-form-note">' + tool.fields.length + ' campos &middot; sin registro &middot; resultado inmediato</span></div>';

  form.addEventListener('focusin', function () {
    if (started) return;
    started = true;
    track('tool_start', { tool_id: key, tool_name: tool.title });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!started) { started = true; track('tool_start', { tool_id: key, tool_name: tool.title }); }
    values = {};
    var missing = [];
    tool.fields.forEach(function (f) {
      var el = document.getElementById('tpf-' + f.name);
      values[f.name] = el ? el.value.trim() : '';
      if (!values[f.name]) missing.push({ f: f, el: el });
    });
    if (missing.length) {
      status.textContent = 'Faltan campos: ' + missing.map(function (m) { return m.f.label; }).join(', ');
      if (missing[0].el) missing[0].el.focus();
      return;
    }
    status.textContent = '';
    var r = tool.calc(values);
    var bullets = r.bullets.map(function (b) {
      return '<li class="' + (b.gap ? 'is-gap' : '') + '">' + esc(b.t) + '</li>';
    }).join('');
    result.innerHTML =
      '<div class="dw-tool-score"><b>' + esc(r.score) + '</b><span>' + esc(r.scoreLabel) + '</span></div>' +
      '<div class="dw-tool-finding"><strong>1 hallazgo</strong>' + r.finding + '</div>' +
      '<ul class="dw-tool-list">' + bullets + '</ul>' +
      '<div class="dw-tool-next">' +
        '<p><strong>&iquest;Quiere que lo revisemos en 15 minutos?</strong> Déjenos su WhatsApp o correo y le enviamos este diagnóstico con el siguiente paso concreto.</p>' +
        '<div class="dw-field"><label for="tp-contacto">Su WhatsApp o correo</label><input id="tp-contacto" type="text" autocomplete="email" placeholder="+57 3xx xxx xxxx o correo@empresa.com"></div>' +
        '<div class="tp-actions">' +
          '<a class="dw-tool-wa" id="tp-wa" href="#">Enviar diagnóstico y abrir WhatsApp &rarr;</a>' +
          '<button type="button" class="tp-secondary" id="tp-mail">Enviarlo por correo</button>' +
        '</div>' +
        '<button type="button" class="tp-again" id="tp-again">Recalcular</button>' +
      '</div>';
    result.hidden = false;
    form.hidden = true;
    track('tool_completed', { tool_id: key, tool_name: tool.title, result_score: String(r.score || ''), result_label: String(r.scoreLabel || '') });

    var waBtn = document.getElementById('tp-wa');
    var mailBtn = document.getElementById('tp-mail');
    var again = document.getElementById('tp-again');
    var contactEl = document.getElementById('tp-contacto');
    waBtn.href = 'https://wa.me/' + D.WA + '?text=' + encodeURIComponent(r.wa);

    function withContact() {
      var c = (contactEl.value || '').trim();
      return r.wa + (c ? ' Me escribo desde ' + c + '.' : '');
    }
    function lead(origin) {
      return D.sendLead({ key: key, tool: tool, values: values, contact: (contactEl.value || '').trim(), accessKey: accessKey, webhook: webhook, statusEl: status, origin: origin });
    }

    waBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      waBtn.href = 'https://wa.me/' + D.WA + '?text=' + encodeURIComponent(withContact());
      lead('tool-page:' + key);
      window.open(waBtn.href, '_blank', 'noopener,noreferrer');
    });

    mailBtn.addEventListener('click', function () {
      var c = (contactEl.value || '').trim();
      if (!c || c.indexOf('@') === -1) {
        status.textContent = 'Escriba un correo válido para enviarlo por ese medio.';
        contactEl.focus();
        return;
      }
      lead('tool-page-mail:' + key);
    });

    again.addEventListener('click', function () {
      result.hidden = true;
      result.innerHTML = '';
      form.hidden = false;
      status.textContent = '';
      var first = form.querySelector('input,select');
      if (first) first.focus({ preventScroll: true });
    });

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      result.scrollIntoView({ block: 'nearest' });
    } else {
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  /* Pausa de animaciones decorativas fuera de pantalla */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('is-paused', !e.isIntersecting); });
  }, { threshold: 0.05 }) : null;
  if (io) document.querySelectorAll('[data-pause]').forEach(function (el) { io.observe(el); });
})();
