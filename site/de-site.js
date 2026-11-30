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

  // Call-back form: checks the required fields, then opens a filled-in email (there is no form server)
  var form = document.querySelector('[data-callback]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'tel' && f.value.replace(/\D/g, '').length < 8) || (f.type === 'email' && f.value && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) { ok = false; if (!first) first = f; }
      });
      if (!ok) { first.focus(); return; }
      var d = function (n) { var f = form.elements[n]; return f ? f.value.trim() : ''; };
      var body = [
        'Name: ' + d('name'),
        'Mobile: ' + d('mobile'),
        'Email: ' + (d('email') || '-'),
        'Suburb or town: ' + d('suburb'),
        'What it is about: ' + d('topic'),
        '',
        d('details') || ''
      ].join('\r\n');
      var subject = 'Call back request: ' + d('topic') + ', ' + d('suburb');
      window.location.href = 'mailto:liam@designedelectrics.com.au?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      var msg = form.querySelector('.form-msg'); if (msg) msg.setAttribute('data-show', '');
    });
  }
})();
