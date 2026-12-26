/* DuetRight site links 1.0.0 (2026-12-25)
   Adds our YouTube channel to the top bar of every page and brings the footer link lists up to date.
   Works on the three page styles of duetright.com: 3D pages (.header-right), service pages (.header-actions)
   and pages with the shared Webflow menu (.nav_wrap). It only adds; nothing on the page is removed.
   Undo: remove the script. Source: project files site-links/. */
(function () {
  'use strict';
  if (window.__drLinks) return;
  window.__drLinks = '1.0.0';

  var YT = 'https://www.youtube.com/@WeDuetRight';
  var MARK = '<svg class="dr-yt-mark" viewBox="0 0 28 20" aria-hidden="true" focusable="false"><rect width="28" height="20" rx="5.5" fill="#f03"/><path d="M11.4 5.7v8.6L18.8 10z" fill="#fff"/></svg>';

  /* footer lists: [address, label, after-this-address or null = end] */
  var PAGES = [['/3dmodels', '3D Models', '/our-design']];
  var SERVICES = [
    ['/microcement-shower', 'Microcement Shower'],
    ['/microcement-vs-tile', 'Microcement vs. Tile'],
    ['/tub-to-shower-conversion', 'Tub to Shower'],
    ['/walk-in-dual-shower-seattle', 'Walk-in Showers'],
    ['/small-bathroom-renovation-seattle', 'Small Bathrooms'],
    ['/seattle-shower-glass', 'Shower Glass'],
    ['/seattle-bathroom-lighting', 'Bathroom Lighting'],
    ['/seattle-bathroom-waterproofing', 'Waterproofing'],
    ['/accessible-bathroom-renovation-seattle', 'Accessible Bathrooms'],
    ['/shower-leak-water-damage-seattle', 'Shower Leak Repair'],
    ['/home-renovation-seattle-wa', 'Home Repairs']
  ];
  var EXPLORE = [
    ['/3dmodels', '3D Models'],
    ['/bathroom-planner', '3D Bathroom Planner'],
    ['/bathroom-style-quiz', 'Bathroom Style Quiz'],
    ['/materials', 'Materials Palette'],
    ['/waterproofing-lab', 'Waterproofing Lab'],
    ['/bricks', 'Brick Models'],
    ['/van', 'Meet Lola, Our Van'],
    ['/labs', 'Labs']
  ];
  var MORE = [['/reviews', 'Reviews'], ['/warranty', 'Warranty'], ['/contact', 'Contact']];
  var FOLLOW = [
    [YT, 'YouTube'],
    ['https://www.instagram.com/weduetright', 'Instagram'],
    ['https://www.facebook.com/duetrightcom', 'Facebook']
  ];

  function path(a) {
    var h = a.getAttribute('href') || '';
    return h.replace(/^https?:\/\/(www\.)?duetright\.com/, '').replace(/\/$/, '') || '/';
  }
  function has(root, href) {
    var as = root.querySelectorAll('a[href]');
    for (var i = 0; i < as.length; i++) {
      var p = path(as[i]);
      if (p === href || as[i].getAttribute('href') === href || (href === '/3dmodels' && p === '/3d-models')) return as[i];
    }
    return null;
  }
  function link(href, label, cls) {
    var a = document.createElement('a');
    a.href = href; a.textContent = label;
    if (cls) a.className = cls;
    if (/^https?:/.test(href)) a.rel = 'noopener';
    a.setAttribute('data-dr-links', '');
    return a;
  }
  function css(text) {
    var s = document.createElement('style');
    s.setAttribute('data-dr-links', '');
    s.textContent = text;
    document.head.appendChild(s);
  }
  function ytButton(extra) {
    var a = document.createElement('a');
    a.className = 'dr-yt' + (extra ? ' ' + extra : '');
    a.href = YT; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'Watch DuetRight on YouTube (opens in a new tab)');
    a.setAttribute('data-dr-links', '');
    a.innerHTML = MARK + '<span class="dr-yt-t">YouTube</span>';
    return a;
  }

  css(
    'a.dr-yt{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex:none;box-sizing:border-box;height:44px;min-width:44px;margin:0;padding:0 12px;' +
    'border:1px solid rgba(255,255,255,.6);border-radius:10px;background:transparent;color:#fff;font:600 14px/1 inherit;font-family:inherit;text-decoration:none;white-space:nowrap;' +
    '-webkit-tap-highlight-color:transparent;transition:background-color .15s,border-color .15s}' +
    'a.dr-yt:hover{background:rgba(255,255,255,.12);border-color:#fff;color:#fff}' +
    'a.dr-yt:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    'a.dr-yt .dr-yt-mark{display:block;flex:none;width:28px;height:20px}' +
    'a.dr-yt.dr-yt-icon{padding:0;width:44px}' +
    'a.dr-yt.dr-yt-icon .dr-yt-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    'a.dr-yt.dr-yt-mini{width:34px;min-width:34px;border-color:transparent!important;margin-left:-4px;margin-right:-4px}' +
    '.dr-yt-hide{display:none!important}'
  );

  /* ---------- top bar ---------- */
  function fit(btn, row, tight) {
    /* Try the button with its word, then as an icon, then small. A try counts only if nothing else in the bar
       changes size, wraps or leaves the screen. "tight" names a class for the bar that frees room as a last step. */
    var bar = row.closest('header, .nav_wrap') || row;
    function seen() {
      var list = [], els = row.querySelectorAll('a, button');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (e === btn || e.hasAttribute('data-dr-links')) continue;
        var r = e.getBoundingClientRect();
        if (r.width && r.height) list.push([e, r.width, r.height, r.right, r.top]);
      }
      return list;
    }
    function ok(base, h, edge) {
      if (Math.abs(bar.getBoundingClientRect().height - h) > 0.6) return false;
      var b = btn.getBoundingClientRect();
      if (!b.width) return true;
      if (b.right > edge + 0.6 || b.left < 0) return false;
      for (var i = 0; i < base.length; i++) {
        var r = base[i][0].getBoundingClientRect();
        if (Math.abs(r.width - base[i][1]) > 0.6 || Math.abs(r.height - base[i][2]) > 0.6) return false;
        if (r.right > edge + 0.6 || Math.abs(r.top - base[i][4]) > 0.6) return false;
      }
      return true;
    }
    function run() {
      if (tight) bar.classList.remove(tight);
      btn.classList.add('dr-yt-hide');
      btn.classList.remove('dr-yt-icon', 'dr-yt-mini');
      var base = seen(), h = bar.getBoundingClientRect().height, edge = 0;
      for (var i = 0; i < base.length; i++) edge = Math.max(edge, base[i][3]);
      if (!edge) edge = Math.min(document.documentElement.clientWidth, row.getBoundingClientRect().right);
      btn.classList.remove('dr-yt-hide');
      if (ok(base, h, edge)) return;
      btn.classList.add('dr-yt-icon');
      if (ok(base, h, edge)) return;
      btn.classList.add('dr-yt-mini');
      if (ok(base, h, edge)) return;
      if (tight) {
        btn.classList.remove('dr-yt-mini');
        bar.classList.add(tight);
        if (ok(seen(), bar.getBoundingClientRect().height, edge)) return;
        btn.classList.add('dr-yt-mini');
      }
    }
    run();
    var t, t2;
    /* twice: buttons in the bar animate their size when a breakpoint is crossed */
    window.addEventListener('resize', function () { clearTimeout(t); clearTimeout(t2); t = setTimeout(run, 60); t2 = setTimeout(run, 450); });
    window.addEventListener('load', run);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    setTimeout(run, 1200); setTimeout(run, 3000);
    /* the bar's own buttons can change size late (animated breakpoints, the key and Morgan arriving): fit again then */
    if (window.ResizeObserver) {
      var t3, ro = new ResizeObserver(function () { clearTimeout(t3); t3 = setTimeout(run, 120); });
      var kids = row.querySelectorAll('a, button');
      for (var k = 0; k < kids.length; k++) if (kids[k] !== btn) ro.observe(kids[k]);
      ro.observe(row);
    }
    if (window.MutationObserver) {
      var t4, seenKids = row.querySelectorAll('a, button').length;
      new MutationObserver(function () {
        var n = row.querySelectorAll('a, button').length;
        if (n === seenKids) return;
        seenKids = n; clearTimeout(t4); t4 = setTimeout(run, 60);
      }).observe(row, { childList: true, subtree: true });
    }
  }
  
  function header() {
    var btn, row, watch;
    /* 1. 3D pages */
    var hr = document.querySelector('header.site-header .header-right');
    if (hr) {
      row = hr.parentNode;
      btn = ytButton('dr-yt-a');
      var cta = hr.querySelector('.header-cta');
      hr.insertBefore(btn, cta || null);
      css('header.site-header a.dr-yt-a{height:46px;border-width:2px;border-color:rgba(255,255,255,.5)}' +
          '@media(max-width:760px){header.site-header a.dr-yt-a{height:44px;width:44px;padding:0}' +
          'header.site-header a.dr-yt-a .dr-yt-t{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
          'header.site-header .header-right{order:0}}' +
          '@media(max-width:359px){header.site-header a.dr-yt-a{width:38px;min-width:38px;border:0}}');
      css('@media(min-width:761px){header.site-header.dr-yt-tight .header-ask .ask-t{display:none}header.site-header.dr-yt-tight .header-ask .ask-ico{display:block}header.site-header.dr-yt-tight .header-ask{min-width:46px;justify-content:center}}');
      fit(btn, row, 'dr-yt-tight');
      var nav = document.querySelector('header.site-header nav.nav');
      var labs = nav && has(nav, '/labs');
      if (nav && !has(nav, YT)) {
        var m = link(YT, 'Watch us on YouTube', 'm-only');
        m.target = '_blank';
        nav.insertBefore(m, labs ? labs.nextSibling : null);
      }
      return;
    }
    /* 2. service pages */
    var ha = document.querySelector('header.site-header .header-actions');
    if (ha) {
      row = ha.parentNode;
      btn = ytButton('dr-yt-b');
      ha.insertBefore(btn, ha.querySelector('.start') || null);
      var call = row.querySelector('.header-call');
      var small = ytButton('dr-yt-b dr-yt-icon dr-yt-b-m');
      if (call) row.insertBefore(small, call);
      css('header.site-header a.dr-yt-b{border-radius:9px;border-color:rgba(255,255,255,.7)}' +
          'header.site-header a.dr-yt-b-m{display:none;margin-left:auto}' +
          'header.site-header a.dr-yt-b-m + .header-call{margin-left:0}');
      /* the small one shows exactly when the wide group is hidden */
      var sync = function () {
        var hidden = getComputedStyle(ha).display === 'none';
        small.style.display = hidden ? 'inline-flex' : 'none';
      };
      sync(); window.addEventListener('resize', sync);
      fit(btn, row);
      return;
    }
    /* 3. pages with the shared menu */
    var mr = document.querySelector('.nav_wrap .navbar_menu-right');
    var ban = document.querySelector('.banner_wrap a[href*="youtube.com/@WeDuetRight"]');
    if (ban && ban.getBoundingClientRect().height > 0) return; /* these pages already show "Click to Watch Our Channel!" on top */
    if (mr) {
      btn = ytButton('dr-yt-c');
      var start = mr.querySelector('a[href="/start"]');
      mr.insertBefore(btn, start || null);
      var mb = document.querySelector('.nav_wrap .navbar_menu_btn_wrap');
      if (mb) {
        var mob = ytButton('dr-yt-c dr-yt-icon dr-yt-c-m');
        mb.insertBefore(mob, mb.firstChild);
        /* on the very smallest phones a few pages have no room left: there the menu button wins */
        var room = function () {
          mob.classList.remove('dr-yt-hide');
          var last = mb.lastElementChild, edge = document.documentElement.clientWidth;
          if (last && last.getBoundingClientRect().width && last.getBoundingClientRect().right > edge + 0.5) mob.classList.add('dr-yt-hide');
        };
        room(); window.addEventListener('resize', room); window.addEventListener('load', room); setTimeout(room, 1500);
      }
      css('.nav_wrap a.dr-yt-c{height:42px;border-radius:5px}' +
          '.nav_wrap a.dr-yt-c.dr-yt-icon{width:44px}' +
          '.nav_wrap a.dr-yt-c-m{display:none;height:44px;border:0;margin-right:2px}' +
          '@media(max-width:991px){.nav_wrap .navbar_menu-right a.dr-yt-c{display:none}.nav_wrap a.dr-yt-c-m{display:inline-flex}}' +
          '@media(max-width:374px){.nav_wrap a.dr-yt-c.dr-yt-c-m.dr-yt-icon{width:32px;min-width:32px;margin-right:0}}' +
          '@media(min-width:375px) and (max-width:413px){.navbar_menu_btn_wrap .phone-number{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:44px;height:44px;padding:0;border:1px solid rgba(255,255,255,.6);border-radius:5px;font-size:0}' +
          '.navbar_menu_btn_wrap .phone-number::before{content:"";width:20px;height:20px;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'%23fff\'%3E%3Cpath d=\'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z\'/%3E%3C/svg%3E") center/contain no-repeat}}' +
          '@media(min-width:992px){.nav_wrap.dr-yt-tight .navbar_link,.nav_wrap.dr-yt-tight .navbar-dropdown1_dropdown-toggle{padding-left:4px!important;padding-right:4px!important}.nav_wrap.dr-yt-tight .navbar_menu-right{column-gap:8px!important}}');
      fit(btn, mr.closest('.nav_contain') || mr, 'dr-yt-tight');
    }
  }

  /* ---------- footer ---------- */
  function addList(holder, list, make, anchorFor) {
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (has(holder.scope || holder, it[0])) continue;
      var node = make(it[0], it[1]);
      var after = it[2] && has(holder, it[2]);
      var ref = after ? anchorFor(after).nextSibling : null;
      (after ? anchorFor(after).parentNode : holder).insertBefore(node, ref);
    }
  }
  function byHeading(cols, re, sel) {
    for (var i = 0; i < cols.length; i++) {
      var h = cols[i].querySelector(sel);
      if (h && re.test(h.textContent)) return cols[i];
    }
    return null;
  }

  function footer() {
    /* 1. 3D pages: <div class="cols"><div><h2/><ul><li><a>… */
    var cols = document.querySelector('footer.site-footer .cols');
    if (cols) {
      var kids = [].slice.call(cols.children);
      var li = function (h, t) { var l = document.createElement('li'); l.appendChild(link(h, t)); return l; };
      var liOf = function (a) { return a.closest('li'); };
      var pages = byHeading(kids, /^pages$/i, 'h2'), serv = byHeading(kids, /^services$/i, 'h2'), follow = byHeading(kids, /^follow$/i, 'h2');
      if (pages) addList(pages.querySelector('ul'), PAGES, li, liOf);
      if (serv) addList(serv.querySelector('ul'), SERVICES, li, liOf);
      if (serv && !byHeading(kids, /3d/i, 'h2')) {
        var d = document.createElement('div');
        d.setAttribute('data-dr-links', '');
        d.innerHTML = '<h2>Explore in 3D</h2><ul></ul>';
        var ul = d.querySelector('ul');
        for (var i = 0; i < EXPLORE.length; i++) if (EXPLORE[i][0] !== '/3dmodels' || !pages) ul.appendChild(li(EXPLORE[i][0], EXPLORE[i][1]));
        cols.insertBefore(d, serv.nextSibling);
        cols.classList.add('dr-cols-6');
      }
      if (follow) {
        var yt = has(follow, YT);
        if (yt) { var f = follow.querySelector('ul'); f.insertBefore(liOf(yt), f.firstChild); yt.innerHTML = MARK + '<span>YouTube</span>'; yt.classList.add('dr-yt-foot'); }
      }
      css('footer.site-footer a.dr-yt-foot{display:inline-flex;align-items:center;gap:8px}' +
          'footer.site-footer a.dr-yt-foot .dr-yt-mark{width:24px;height:17px;flex:none}' +
          '@media(min-width:900px) and (max-width:1099px){footer.site-footer .cols.dr-cols-6{grid-template-columns:repeat(5,minmax(0,1fr))!important;column-gap:20px!important}}' +
          '@media(min-width:1100px){footer.site-footer .cols.dr-cols-6{grid-template-columns:1.25fr repeat(5,minmax(0,1fr))!important;column-gap:28px!important}}');
      return;
    }
    /* 2. service pages: <div><h2/><a/><a/>… */
    var wrap = document.querySelector('footer.site-footer > .wrap');
    if (wrap) {
      var divs = [].slice.call(wrap.children);
      var a1 = function (h, t) { return link(h, t); };
      var self = function (a) { return a; };
      var work = byHeading(divs, /our work/i, 'h2'), plan = byHeading(divs, /plan a project/i, 'h2');
      if (work) addList(work, PAGES, a1, self);
      if (plan) addList(plan, [['/warranty', 'Warranty'], ['/contact', 'Contact']], a1, self);
      if (work && !has(wrap, '/bathroom-planner')) {
        var e = document.createElement('div');
        e.setAttribute('data-dr-links', '');
        e.innerHTML = '<h2>Explore in 3D</h2>';
        for (var j = 1; j < EXPLORE.length; j++) e.appendChild(link(EXPLORE[j][0], EXPLORE[j][1]));
        var h = document.createElement('h2'); h.textContent = 'Follow'; h.className = 'dr-foot-gap'; e.appendChild(h);
        for (var k = 0; k < FOLLOW.length; k++) {
          var fl = link(FOLLOW[k][0], FOLLOW[k][1]);
          if (k === 0) { fl.innerHTML = MARK + '<span>YouTube</span>'; fl.className = 'dr-yt-foot'; }
          e.appendChild(fl);
        }
        wrap.insertBefore(e, plan ? plan.nextSibling : null);
        wrap.classList.add('dr-cols-5');
      }
      css('footer.site-footer a.dr-yt-foot{display:inline-flex;align-items:center;gap:8px}' +
          'footer.site-footer a.dr-yt-foot .dr-yt-mark{width:24px;height:17px;flex:none}' +
          'footer.site-footer h2.dr-foot-gap{margin-top:18px}' +
          '@media(min-width:1000px){footer.site-footer > .wrap.dr-cols-5{grid-template-columns:repeat(5,minmax(0,1fr))!important;column-gap:24px!important}}');
      return;
    }
    /* 3. pages with the shared footer */
    var menu = document.querySelector('footer.footer_wrap .footer_menu_wrap');
    if (menu) {
      var lists = [].slice.call(menu.children);
      var a2 = function (h, t) { return link(h, t, 'footer1_link'); };
      var same = function (a) { return a; };
      var box = function (c) { return c && c.querySelector('.footer1_link') ? c.querySelector('.footer1_link').parentNode : null; };
      var co = byHeading(lists, /company/i, '.u-text-h6'), sv = byHeading(lists, /services/i, '.u-text-h6'), rs = byHeading(lists, /resources/i, '.u-text-h6');
      var whole = menu.closest('footer');
      var scoped = function (b) { b.scope = whole; return b; };
      if (box(rs)) addList(scoped(box(rs)), PAGES, a2, same);
      if (box(sv)) addList(scoped(box(sv)), SERVICES, a2, same);
      if (box(co)) addList(scoped(box(co)), [['/reviews', 'Reviews'], ['/warranty', 'Warranty']], a2, same);
      if (sv && !has(whole, '/bathroom-planner')) {
        var n = sv.cloneNode(true);
        n.setAttribute('data-dr-links', '');
        n.querySelector('.u-text-h6').textContent = 'Explore in 3D';
        var b = box(n); b.innerHTML = '';
        for (var q = 1; q < EXPLORE.length; q++) b.appendChild(a2(EXPLORE[q][0], EXPLORE[q][1]));
        menu.insertBefore(n, sv.nextSibling);
        menu.classList.add('dr-cols-4');
      }
      css('@media(min-width:992px){footer.footer_wrap .footer_menu_wrap.dr-cols-4{grid-template-columns:repeat(4,minmax(0,1fr))!important}}' +
          '@media(min-width:992px) and (max-width:1279px){footer.footer_wrap .footer_list{grid-template-columns:1fr 2.4fr}}');
    }
  }

  function run() {
    try { header(); } catch (e) { if (window.console) console.warn('dr-links header', e); }
    try { footer(); } catch (e2) { if (window.console) console.warn('dr-links footer', e2); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
