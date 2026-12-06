/* Designed Electrics site behaviour: menus, hero video, reveal on scroll, call-back form. No libraries. */
(function () {
  document.documentElement.classList.add('js');

  // Services dropdown (desktop)
  document.querySelectorAll('.nav-drop').forEach(function (drop) {
    var btn = drop.querySelector('button');
    function set(open) { if (open) drop.setAttribute('data-open', ''); else drop.removeAttribute('data-open'); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    var hoveredAt = 0;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      // a click straight after hover-open keeps it open instead of closing it again
      if (Date.now() - hoveredAt < 600) { set(true); return; }
      set(!drop.hasAttribute('data-open'));
    });
    drop.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover)').matches) { hoveredAt = Date.now(); set(true); } });
    drop.addEventListener('mouseleave', function () { if (matchMedia('(hover: hover)').matches) set(false); });
    document.addEventListener('click', function (e) { if (!drop.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  });

  // Mobile menu
  var menu = document.querySelector('.mobile-nav');
  document.querySelectorAll('[data-menu-open],[data-menu-close]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.hasAttribute('data-menu-open');
      if (open) menu.setAttribute('data-open', ''); else menu.removeAttribute('data-open');
      document.body.style.overflow = open ? 'hidden' : '';
      document.querySelectorAll('[data-menu-open]').forEach(function (x) { x.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    });
  });
  if (menu) menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { menu.removeAttribute('data-open'); document.body.style.overflow = ''; }); });

  // Hero video: play muted, loop; leave the poster if motion is reduced or autoplay is blocked
  var v = document.querySelector('.hero-media video');
  if (v) {
    v.muted = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
  }

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add('in'); }); }

  // Call-back form: sends to the enquiry server, which saves the lead in Jobflow and emails it to us.
  // Same pattern as the /quote form: hidden honeypot, fill time, and a filled-in email if the server
  // cannot be reached, so a request is never lost.
  var form = document.querySelector('[data-callback]');
  if (form) {
    var ENQUIRY_URL = 'https://vlpwgqpphagveekajhmo.supabase.co/functions/v1/website-enquiry';
    var formStart = Date.now();
    var FIELD = { name: 'name', phone: 'mobile', email: 'email', suburb: 'suburb', detail: 'details' };
    var msg = form.querySelector('.form-msg');
    var btn = form.querySelector('[type="submit"]');
    var btnText = btn ? btn.textContent : '';
    var say = function (text, isError) {
      if (!msg) return;
      msg.textContent = text;
      if (isError) msg.setAttribute('data-error', ''); else msg.removeAttribute('data-error');
      msg.setAttribute('data-show', '');
    };
    var release = function () { if (btn) { btn.disabled = false; btn.textContent = btnText; } };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'tel' && f.value.replace(/\D/g, '').length < 8) || (f.type === 'email' && f.value && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) { ok = false; if (!first) first = f; }
      });
      var em = form.elements.email;
      if (em && em.value.trim() && !/^\S+@\S+\.\S+$/.test(em.value.trim())) { em.setAttribute('aria-invalid', 'true'); ok = false; if (!first) first = em; }
      if (!ok) { first.focus(); return; }
      var d = function (n) { var f = form.elements[n]; return f ? f.value.trim() : ''; };
      var sel = form.elements.topic;
      var topic = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : '';
      var code = sel ? sel.value : '';
      var viaEmail = function () {
        var body = [
          'Name: ' + d('name'),
          'Mobile: ' + d('mobile'),
          'Email: ' + (d('email') || 'not given'),
          'Suburb or town: ' + d('suburb'),
          'What it is about: ' + topic,
          '',
          d('details') || ''
        ].join('\r\n');
        var subject = 'Call back request: ' + topic + ', ' + d('suburb');
        window.location.href = 'mailto:liam@designedelectrics.com.au?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        say('Your email app should now be open with your details. Press send. If nothing opened, call 0438 593 586 or email liam@designedelectrics.com.au.');
        release();
      };
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      var payload = {
        need: code ? [code] : [], needText: topic, property: '', timing: '',
        detail: d('details') || ('Call back requested: ' + topic),
        suburb: d('suburb'), name: d('name'), phone: d('mobile'), email: d('email'),
        website: d('website'), elapsed: Date.now() - formStart, page: location.pathname
      };
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
      fetch(ENQUIRY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().then(function (j) { return { good: r.ok, j: j }; }).catch(function () { return { good: false, j: {} }; }); })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          if (res.good && res.j && res.j.ok) {
            form.reset();
            say('Thanks, it is with us. We will call you back on the number you gave. If it is urgent, call 0438 593 586.');
            if (btn) btn.textContent = 'Sent';
            return;
          }
          if (res.j && res.j.field) {
            var f = form.elements[FIELD[res.j.field] || ''];
            if (f) { f.setAttribute('aria-invalid', 'true'); f.focus(); }
            say(res.j.error || 'Please check your details and send it again.', true);
            release();
            return;
          }
          viaEmail();
        })
        .catch(function () { if (timer) clearTimeout(timer); viaEmail(); });
    });
  }
})();
