/* ==========================================================================
   Publication landscape: one dot per paper, read from data/publications.json,
   so it updates itself whenever a paper is added there.
   ========================================================================== */
(function () {
    'use strict';
    var host = document.getElementById('landscape');
    if (!host) return;
    var TOPICS = {
        ai: 'AI & language models', systems: 'Transport systems', energy: 'Energy & electric vehicles', policy: 'Policy & ownership',
        sustainable: 'Sustainable mobility', behaviour: 'Travel & risk behaviour', safety: 'Road safety', future: 'Future technology', simulation: 'Traffic simulation'
    };
    var TYPES = [['journal', 'Journal article'], ['conference', 'Conference paper'], ['chapter', 'Book chapter']];
    var plot = host.querySelector('.ls-plot'), tip = host.querySelector('.ls-tip'), legend = host.querySelector('.ls-legend');
    var dots = [], mode = 'topic', only = null, shown = null;

    function typeOf(p) { return p.category === 'conference' ? 'conference' : p.category === 'book-chapter' ? 'chapter' : 'journal'; }
    function linkOf(p) {
        if (p.doi && p.doiStatus !== 'pending-activation') return 'https://doi.org/' + p.doi;
        return p.url || 'pages/publications.html';
    }
    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

    function layout() {
        var groups = {}, W = plot.clientWidth, narrow = W < 620;
        dots.forEach(function (d) { var k = mode === 'topic' ? d.topic : d.p.year; (groups[k] = groups[k] || []).push(d); });
        var keys = Object.keys(groups).sort(function (a, b) { return mode === 'topic' ? groups[b].length - groups[a].length || a.localeCompare(b) : b - a; });
        var most = Math.max.apply(null, keys.map(function (k) { return groups[k].length; }));
        var cell = narrow ? 30 : Math.max(28, Math.min(54, Math.floor((W - 230 - 60) / most))), label = narrow ? 0 : 230, per = Math.max(1, Math.floor((W - label - 44) / cell)), y = 0, order = 0;
        host.classList.toggle('is-narrow', narrow); plot.style.setProperty('--cell', cell + 'px');
        plot.querySelectorAll('.ls-row').forEach(function (n) { n.remove(); });
        keys.forEach(function (k) {
            var g = groups[k].sort(function (a, b) { return a.rank - b.rank || b.p.year - a.p.year; });
            var top = y + (narrow ? 26 : 0), lines = Math.ceil(g.length / per);
            var row = el('div', 'ls-row'), h = (narrow ? 26 : 0) + lines * cell + 14;
            row.style.top = y + 'px'; row.style.height = h + 'px';
            var count = el('span', 'ls-count', g.length);
            if (!narrow) { count.style.left = label + (lines > 1 ? per : g.length) * cell + 12 + 'px'; count.style.top = 7 + 'px'; }
            row.append(el('span', 'ls-name', mode === 'topic' ? (TOPICS[k] || k.charAt(0).toUpperCase() + k.slice(1)) : k), count);
            plot.appendChild(row);
            g.forEach(function (d, i) {
                d.el.style.transform = 'translate(' + (label + (i % per) * cell) + 'px,' + (top + 7 + Math.floor(i / per) * cell) + 'px)';
                d.el.style.transitionDelay = Math.min(i * 12, 300) + 'ms'; d.order = order++;
            });
            y += h;
        });
        plot.style.height = y + 'px';
        dots.sort(function (a, b) { return a.order - b.order; });
        /* reading order follows the picture; one tab stop, then arrow keys */
        dots.forEach(function (d) { plot.appendChild(d.el); });
    }
    function show(d) {
        shown = d;
        tip.replaceChildren(el('span', 'ls-tip-meta', d.label + (d.p.category === 'accepted-journal' ? ' (accepted)' : '') + ' · ' + d.p.year), el('strong', '', d.p.title), el('em', '', d.p.venue), el('span', 'ls-tip-go', linkOf(d.p).indexOf('http') === 0 ? 'Select to open the paper' : 'Select to see it in the full list'));
        tip.hidden = false;
        var a = d.el.getBoundingClientRect(), b = host.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
        var x = Math.min(Math.max(0, a.left - b.left + a.width / 2 - w / 2), b.width - w), y = a.top - b.top - h - 10;
        if (a.top - h - 10 < 84) y = a.bottom - b.top + 10;
        tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function hide() { tip.hidden = true; shown = null; }
    function focusDot(i) { dots.forEach(function (d) { d.el.tabIndex = -1; }); var d = dots[(i + dots.length) % dots.length]; d.el.tabIndex = 0; return d; }

    fetch('data/publications.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
        var counts = {};
        dots = data.publications.map(function (p) {
            var t = typeOf(p), rank = TYPES.findIndex(function (x) { return x[0] === t; }), a = el('a', 'ls-dot ls-' + t + (p.category === 'accepted-journal' ? ' is-accepted' : ''));
            counts[t] = (counts[t] || 0) + 1;
            a.href = linkOf(p); if (a.href.indexOf('doi.org') > 0 || p.url) { a.target = '_blank'; a.rel = 'noopener'; }
            var d = { p: p, el: a, type: t, rank: rank, topic: (p.visual && p.visual.theme) || 'other', label: TYPES[rank][1] };
            a.setAttribute('aria-label', d.label + ', ' + p.year + ': ' + p.title);
            a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') show(d); }); a.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hide(); });
            /* on touch screens the first tap previews the paper, the second opens it */
            var touch = false;
            a.addEventListener('pointerdown', function (e) { touch = e.pointerType === 'touch' && shown !== d; });
            a.addEventListener('click', function (e) { if (touch) { e.preventDefault(); touch = false; show(d); } });
            a.addEventListener('focus', function () { if (!touch) show(d); }); a.addEventListener('blur', hide);
            a.addEventListener('keydown', function (e) {
                var s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                if (s) { e.preventDefault(); focusDot(dots.indexOf(d) + s).el.focus(); } else if (e.key === 'Escape') hide();
            });
            return d;
        });
        TYPES.forEach(function (t) {
            if (!counts[t[0]]) return;
            var b = el('button', 'ls-key'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
            b.append(el('i', 'ls-swatch ls-' + t[0]), document.createTextNode(t[1] + 's '), el('b', '', counts[t[0]]));
            b.addEventListener('click', function () {
                only = only === t[0] ? null : t[0];
                legend.querySelectorAll('.ls-key').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b && only !== null)); });
                dots.forEach(function (d) { d.el.classList.toggle('is-dim', only !== null && d.type !== only); });
            });
            legend.appendChild(b);
        });
        if (data.publications.some(function (p) { return p.category === 'accepted-journal'; })) {
            var n = el('span', 'ls-note'); n.append(el('i', 'ls-swatch ls-journal is-accepted'), document.createTextNode('Ring: accepted, not yet published')); legend.appendChild(n);
        }
        layout(); focusDot(0);
        host.querySelectorAll('[data-mode]').forEach(function (b) {
            b.addEventListener('click', function () {
                mode = b.dataset.mode; hide();
                host.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
                layout(); focusDot(0);
            });
        });
        var w = plot.clientWidth;
        new ResizeObserver(function () { if (plot.clientWidth !== w) { w = plot.clientWidth; layout(); } }).observe(plot);
        new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { host.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.15 }).observe(plot);
    }).catch(function () {
        plot.innerHTML = '<p>The chart could not load. See the <a href="pages/publications.html">full publication list</a>.</p>';
    });
})();
