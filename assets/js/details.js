/* Small interactions for the whole site. Everything here is an extra: with
   JavaScript off, or with "reduce motion" on, every page still reads the same. */
(function () {
  'use strict';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* 1. Gesture as landscape: ridges that rise under the pointer ------------- */
  // Mineral blue and green, after the blue-green landscape in "Body as Brush"
  var INK = [[142, 188, 176], [78, 152, 140], [34, 112, 122], [22, 74, 104]];
  // Peaks stand in groups (host and guest), as in blue-green landscape scrolls: [place, height, width]
  var PEAKS = [
    [[.07, .55, .05], [.13, .86, .035], [.19, .6, .05], [.36, .42, .07], [.52, .62, .04], [.57, .95, .034], [.63, .7, .045], [.8, .5, .06], [.93, .72, .04]],
    [[.02, .8, .04], [.09, .5, .05], [.27, .72, .035], [.32, .98, .03], [.38, .66, .045], [.7, .55, .04], [.75, .82, .032], [.81, .58, .05], [.98, .66, .05]],
    [[.05, .4, .06], [.17, .66, .035], [.22, .88, .028], [.28, .55, .045], [.46, .36, .07], [.85, .7, .035], [.9, 1, .03], [.96, .62, .045]],
    [[0, .85, .05], [.06, .5, .05], [.4, .5, .05], [.46, .74, .035], [.52, .46, .06], [.72, .34, .08], [1, .6, .05]]
  ];
  function hill(u, k) {
    var sum = 0, p = PEAKS[k], i, d, h;
    for (i = 0; i < p.length; i++) {
      d = Math.abs(u - p[i][0]) / p[i][2];
      h = p[i][1] / (1 + Math.pow(d, 2.2) * 0.75);   // rounded summit, long foot
      sum += Math.pow(h, 4);
    }
    return Math.pow(sum, 0.25) * 0.95 + 0.022 * Math.sin(u * 63 + k * 2) + 0.012 * Math.sin(u * 131 + k);
  }
  var SHAPES = {
    mountain: function (u, k) { return hill(u, k); },
    // two voices crossing
    weave: function (u, k) { return 0.5 + 0.38 * Math.sin(u * 12.6 + (k % 2 ? Math.PI : 0) + k * 0.25); },
    // the dramatic arc: rising action, climax, release
    arc: function (u, k) {
      var c = 0.66 - k * 0.035, r = u < c ? Math.pow(u / c, 1.7) : Math.pow(Math.max(0, 1 - (u - c) / (1 - c)), 1.25);
      return 0.06 + r * (0.96 - k * 0.07) + 0.02 * Math.sin(u * 40 + k * 2);
    },
    // a sky you stand inside
    dome: function (u, k) { var d = (u - 0.5) / (0.47 - k * 0.1); return Math.abs(d) < 1 ? 0.04 + 0.96 * Math.pow(1 - d * d, 0.8) : 0.04; },
    // water sleeves
    sleeve: function (u, k) { return 0.46 + 0.36 * Math.sin(u * 8.2 + k * 0.75) * (0.55 + 0.45 * Math.sin(u * 3.1 + 0.4)) + 0.1 * Math.sin(u * 17 + k * 1.3); }
  };

  function Ridge(el) {
    var ctx = el.getContext('2d'), host = el.parentNode, L = INK.length, N = 220;
    var W, H, px = null, push = 0, raf = 0, shape = el.getAttribute('data-shape');
    var y = [], v = [], k, i;
    for (k = 0; k < L; k++) { y.push(new Float32Array(N + 1)); v.push(new Float32Array(N + 1)); }

    function target(k, i) {
      var u = i / N, t = (SHAPES[shape] || SHAPES.mountain)(u, k);
      if (px !== null) {
        var d = (u - px) * W / (46 + k * 16);
        t += push * (0.62 - k * 0.09) * Math.exp(-d * d);
      }
      return t > 0.95 ? 0.95 + 0.38 * (1 - Math.exp((0.95 - t) / 0.38)) : t;   // never past the top of the sheet
    }
    function sun() {
      // the sun crosses the page on Hong Kong time; at night it is a pale moon
      var now = new Date(), h = (now.getUTCHours() + 8) % 24 + now.getUTCMinutes() / 60;
      var day = h >= 6 && h < 18, p = day ? (h - 6) / 12 : ((h + 6) % 24) / 12;
      var r = Math.max(11, H * 0.075), x = W * (0.08 + 0.84 * p), cy = H * 0.34 - Math.sin(p * Math.PI) * H * 0.2;
      ctx.beginPath(); ctx.arc(x, cy, r, 0, 6.2832);
      ctx.fillStyle = day ? '#c8371f' : '#d9d3c2'; ctx.fill();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      if (el.hasAttribute('data-sun')) sun();
      for (var k = 0; k < L; k++) {
        var top = H * (0.22 + k * 0.15), amp = H * (0.46 - k * 0.03), c = INK[k].join(','), i, x, yy;
        ctx.beginPath();
        for (i = 0; i <= N; i++) {
          x = i / N * W; yy = top + amp * (1 - y[k][i]);
          if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
        }
        ctx.strokeStyle = 'rgba(176,138,62,' + (0.25 + k * 0.12) + ')'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        // mineral colour on the summits, ochre on the slopes, mist at the foot
        var g = ctx.createLinearGradient(0, top, 0, Math.min(H, top + amp * 1.75));
        g.addColorStop(0, 'rgba(' + c + ',1)'); g.addColorStop(0.45, 'rgba(' + c + ',.8)');
        g.addColorStop(0.8, 'rgba(214,190,140,.42)'); g.addColorStop(1, 'rgba(236,226,200,.12)');
        // paper under each ridge, so mist gathers between the layers
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.fillStyle = g; ctx.fill();
      }
    }
    function step() {
      raf = 0; var moving = 0, k, i, f;
      for (k = 0; k < L; k++) for (i = 0; i <= N; i++) {
        f = (target(k, i) - y[k][i]) * (0.05 - k * 0.006);
        v[k][i] = (v[k][i] + f) * 0.84; y[k][i] += v[k][i];
        moving = Math.max(moving, Math.abs(v[k][i]));
      }
      draw();
      if (moving > 0.0004) wake();
    }
    function wake() {
      if (still.matches) { settle(); return; }
      if (!raf) raf = requestAnimationFrame(step);
    }
    function settle() { for (var k = 0; k < L; k++) for (var i = 0; i <= N; i++) { y[k][i] = target(k, i); v[k][i] = 0; } draw(); }
    function size() {
      var r = Math.min(2, window.devicePixelRatio || 1), b = el.getBoundingClientRect();
      if (!b.width) return;
      W = b.width; H = b.height; el.width = Math.round(W * r); el.height = Math.round(H * r);
      ctx.setTransform(r, 0, 0, r, 0, 0); draw();
    }
    host.addEventListener('pointermove', function (e) {
      if (still.matches) return;
      var b = el.getBoundingClientRect(); px = (e.clientX - b.left) / b.width;
      push = e.target.closest('button, a') ? 0 : 1; wake();   // over a theme, let its own shape show
    }, { passive: true });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(function (n) {
      host.addEventListener(n, function (e) { if (n === 'pointerup' && e.pointerType === 'mouse') return; push = 0; wake(); });
    });
    window.addEventListener('resize', size);
    size(); wake();
    this.set = function (s) { shape = s; wake(); };
  }

  var ridges = [].map.call(document.querySelectorAll('canvas.ridge'), function (el) { return new Ridge(el); });
  var themes = document.querySelectorAll('.home-head__themes button');
  [].forEach.call(themes, function (b) {
    function on() {
      [].forEach.call(themes, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      ridges[0].set(b.getAttribute('data-shape'));
    }
    b.addEventListener('click', on); b.addEventListener('focus', on);
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
  });

  /* 2. Copy an email address or a BibTeX entry ------------------------------ */
  var live = document.createElement('div'); live.className = 'sr'; live.setAttribute('role', 'status'); document.body.appendChild(live);
  function clean(s) { return s.replace(/\s+/g, ' ').trim(); }
  function bibtex(btn) {
    var a = btn.closest('.pub'), title = clean(a.querySelector('h3').textContent), year = btn.getAttribute('data-year');
    var people = clean(a.querySelector('.pub-authors').textContent).replace(/\*/g, ''), eds = /\(eds\.\)/.test(people);
    var names = people.replace(/\s*\(eds\.\)/, '').split(/,\s*/), venue = clean(a.querySelector('.pub-venue').textContent).replace(/,\s*\d{4}$/, '');
    var hrefs = [].map.call(a.querySelectorAll('a'), function (l) { return l.href; });
    var doi = btn.getAttribute('data-doi') || hrefs.map(function (h) { return (h.match(/(?:doi\.org|dl\.acm\.org\/doi)\/(?:pdf\/|abs\/)?(10\..+)$/) || [])[1]; }).filter(Boolean)[0];
    var arxiv = hrefs.filter(function (h) { return /arxiv\.org/.test(h); })[0];
    var journal = /Transactions/.test(venue), book = /(Press|Publishing)/.test(venue) && !doi;
    var key = names[0].split(' ').pop().toLowerCase().replace(/[^a-z]/g, '') + year + (title.toLowerCase().match(/[a-z]{4,}/) || ['paper'])[0];
    var rows = [['title', '{' + title + '}'], [eds ? 'editor' : 'author', names.join(' and ')], [book ? 'publisher' : journal ? 'journal' : 'booktitle', journal ? venue.replace(/\s*\([A-Z]+\).*$/, '') : venue], ['year', year]];
    if (doi) rows.push(['doi', decodeURIComponent(doi)]);
    else if (arxiv) rows.push(['url', arxiv]);
    return '@' + (book ? 'book' : journal ? 'article' : 'inproceedings') + '{' + key + ',\n' +
      rows.map(function (r) { return '  ' + r[0] + ' = {' + r[1] + '}'; }).join(',\n') + '\n}\n';
  }
  function put(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select(); var done = document.execCommand('copy'); t.remove(); done ? ok() : no();
    });
  }
  [].forEach.call(document.querySelectorAll('.copy'), function (b) {
    b.addEventListener('click', function () {
      put(b.hasAttribute('data-cite') ? bibtex(b) : b.getAttribute('data-copy')).then(function () {
        b.setAttribute('data-done', ''); live.textContent = 'Copied';
        clearTimeout(b._t); b._t = setTimeout(function () { b.removeAttribute('data-done'); live.textContent = ''; }, 1600);
      }, function () { live.textContent = 'Could not copy'; });
    });
  });

  /* 3. A cover travels from the wall to its own page, and back -------------- */
  function slug(u) { return (String(u || '').match(/\/creations\/([^\/?#]+)/) || [])[1]; }
  function card(s) { return s && document.querySelector('a[href="/creations/' + s + '/"] img'); }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition || !e.activation) return;
    var s = slug(e.activation.entry && e.activation.entry.url), im = card(s), big = document.querySelector('.work-media figure:first-child img');
    if (im) { if (big) big.style.viewTransitionName = 'none'; im.style.viewTransitionName = 'cover'; }
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) [].forEach.call(document.querySelectorAll('a[href^="/creations/"] img, .work-media img'), function (i) { i.style.viewTransitionName = ''; });
  });
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition || !window.navigation || !navigation.activation || document.querySelector('.work-page')) return;
    var im = card(slug(navigation.activation.from && navigation.activation.from.url));
    if (!im || !im.getClientRects().length) return;
    im.style.viewTransitionName = 'cover';
    e.viewTransition.finished.then(function () { im.style.viewTransitionName = ''; });
  });

  /* 4. Look closer: open a picture of a work at full size -------------------- */
  var pics = document.querySelectorAll('.work-media figure > img');
  if (pics.length && window.HTMLDialogElement) {
    var box = document.createElement('dialog'), at = 0; box.className = 'look'; box.setAttribute('aria-label', 'Picture at full size');
    box.innerHTML = '<img alt=""><p></p><button type="button" class="look-x">Close</button>'; document.body.appendChild(box);
    var show = function (i) {
      at = (i + pics.length) % pics.length; var p = pics[at], c = p.parentNode.querySelector('figcaption');
      box.querySelector('img').src = p.src; box.querySelector('img').alt = p.alt;
      box.querySelector('p').textContent = (c ? c.textContent : '') + (pics.length > 1 ? '  ' + (at + 1) + ' of ' + pics.length : '');
    };
    [].forEach.call(pics, function (p, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'look-open'; b.setAttribute('aria-label', 'Enlarge: ' + p.alt);
      p.parentNode.insertBefore(b, p.nextSibling); b.addEventListener('click', function () { show(i); box.showModal(); });
    });
    box.addEventListener('click', function (e) { if (e.target.tagName !== 'IMG') box.close(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  }
})();
