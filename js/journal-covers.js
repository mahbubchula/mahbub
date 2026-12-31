/* ==========================================================================
   Book-style covers for journals, proceedings and books. Shared by both sites.
   The artwork is drawn here; it is not the publishers' own cover artwork.
   To add a journal, add one line to JOURNALS: [name, short name, publisher,
   artwork, dark colour, bright colour]. Unknown venues get a plain cover.
   ========================================================================== */
(function () {
    'use strict';
    var me = document.currentScript, LOGOS = new URL(me.dataset.logos || 'publishers/', me.src).href;
    var PUBLISHERS = {
        elsevier: { name: 'Elsevier', logo: 'elsevier.svg', ratio: 1, word: 'ELSEVIER' },
        springer: { name: 'Springer Nature', logo: 'springer-nature.svg', ratio: 175 / 17 },
        nature: { name: 'Nature Portfolio', logo: 'scientific-reports.svg', ratio: 261 / 32 },
        ieee: { name: 'IEEE', logo: 'ieee.svg', ratio: 24 / 7.2 },
        mdpi: { name: 'MDPI', logo: 'mdpi.svg', ratio: 598.7 / 394.9 },
        frontiers: { name: 'Frontiers', word: 'frontiers' },
        tsp: { name: 'Tech Science Press', word: 'Tech Science Press' },
        psu: { name: 'Prince of Songkla University', word: 'Prince of Songkla University' },
        uthm: { name: 'Penerbit UTHM', word: 'Penerbit UTHM' }
    };
    var JOURNALS = [
        ['Transportation Research Interdisciplinary Perspectives', 'TRIP', 'elsevier', 'routes', '#0e3b43', '#5cc8b4'],
        ['Transportation Research Part F: Traffic Psychology and Behaviour', 'TR-F', 'elsevier', 'waves', '#4a1530', '#f4889a'],
        ['Transport Policy', 'TP', 'elsevier', 'lanes', '#14315c', '#8fb8f0'],
        ['Journal of Urban Mobility', 'JUM', 'elsevier', 'skyline', '#3a2a0d', '#f5b942'],
        ['Journal of Public Transportation', 'JPT', 'elsevier', 'routes', '#0b2f5b', '#ff9d45'],
        ['Results in Engineering', 'RINENG', 'elsevier', 'matrix', '#0b3a3f', '#ffb36b'],
        ['Energy Conversion and Management: X', 'ECM:X', 'elsevier', 'rays', '#123d2a', '#a5d86e'],
        ['Archives of Computational Methods in Engineering', 'ACME', 'springer', 'mesh', '#0b2545', '#6fb1f2'],
        ['Discover Civil Engineering', 'DCE', 'springer', 'arches', '#3d2114', '#f2a27c'],
        ['Journal of Transformative Technologies and Sustainable Development', 'JTTSD', 'springer', 'rings', '#0f3d30', '#7fd6a8'],
        ['Scientific Reports', 'SREP', 'nature', 'net', '#1c1c24', '#e4e8f0'],
        ['IEEE Access', 'ACCESS', 'ieee', 'net', '#00395c', '#5fc3f5'],
        ['Future Transportation', 'FT', 'mdpi', 'lanes', '#1d2a4d', '#9fb4ff'],
        ['Frontiers in Future Transportation', 'FFUTR', 'frontiers', 'rings', '#2b1d52', '#b9a2ff'],
        ['Frontiers in Sustainable Cities', 'FRSC', 'frontiers', 'skyline', '#0f3b3a', '#86dccb'],
        ['Frontiers in Public Health', 'FPUBH', 'frontiers', 'waves', '#4a1d1d', '#ff9f8f'],
        ['Energy Engineering', 'EE', 'tsp', 'rays', '#4a2505', '#ffc145'],
        ['Computers, Materials & Continua', 'CMC', 'tsp', 'mesh', '#2a1a45', '#d2a0f0'],
        ['Computer Modeling in Engineering & Sciences', 'CMES', 'tsp', 'matrix', '#0d2f4f', '#7cc4e8'],
        ['ASEAN Journal of Scientific and Technological Reports', 'AJSTR', 'psu', 'rings', '#12305a', '#f0c75e'],
        ['International Journal of Integrated Engineering', 'IJIE', 'uthm', 'arches', '#1b2f4a', '#9ec7e8']
    ];
    /* Real cover pictures. Use one only when you have the publisher's permission.
       Put the file in the covers folder next to the publishers folder, then add for example:
       'Transport Policy': 'transport-policy.jpg'   The picture then replaces the drawn cover. */
    var REAL_COVERS = {
        'Transportation Research Interdisciplinary Perspectives': 'transportation-research-interdisciplinary-perspectives.png',
        'Transportation Research Part F: Traffic Psychology and Behaviour': 'tr-part-f.webp',
        'Results in Engineering': 'results-in-engineering.webp',
        'Transport Policy': 'transport-policy.webp',
        'Journal of Urban Mobility': 'journal-of-urban-mobility.webp',
        'Journal of Public Transportation': 'journal-of-public-transportation.webp',
        'Energy Conversion and Management: X': 'energy-conversion-and-management-x.webp',
        'Archives of Computational Methods in Engineering': 'archives-of-computational-methods.webp',
        'Discover Civil Engineering': 'discover-civil-engineering.webp',
        'Journal of Transformative Technologies and Sustainable Development': 'transformative-technologies.webp',
        'Energy Engineering': 'energy-engineering.webp',
        'Computer Modeling in Engineering & Sciences': 'cmes.webp',
        'Computers, Materials & Continua': 'cmc.webp'
    };
    /* Journals without a cover picture: a white cover with the publisher's logo in its own colour.
       'title' and 'tile' are pictures in the covers folder. */
    var BRAND_COVERS = {
        'Scientific Reports': { ink: '#111111', sub: 'nature portfolio' },
        'Future Transportation': { ink: '#0b3a20', title: 'future-transportation-name.png', tile: 'future-transportation-tile.png', foot: true },
        'IEEE Access': { ink: '#00629b' },
        'Frontiers in Future Transportation': { ink: '#2b1d52', mark: 'frontiers-logo.png' },
        'Frontiers in Sustainable Cities': { ink: '#0f3b3a', mark: 'frontiers-logo.png' },
        'Frontiers in Public Health': { ink: '#6a1f1f', mark: 'frontiers-logo.png' },
        'ASEAN Journal of Scientific and Technological Reports': { ink: '#12305a' },
        'International Journal of Integrated Engineering': { ink: '#1b2f4a' }
    };
    /* conferences and books: [text to look for, short name, publisher, artwork, dark, bright] */
    var OTHERS = [
        ['Power, Electronics, Communications', 'PECCII', 'ieee', 'net', '#072f4a', '#ffb36b'],
        ['Frontiers of Engineering and Emerging', 'FET', 'ieee', 'mesh', '#2a1f4d', '#c0adff'],
        ['Sustainable Technology and Engineering', 'i-COSTE', 'ieee', 'arches', '#0f3b2e', '#8fdcae'],
        ['Electrical, Control and Instrumentation', 'ICECIE', 'ieee', 'waves', '#3f1d2e', '#ff9db0'],
        ['Artificial Intelligence in Engineering and Technology', 'IICAIET', 'ieee', 'matrix', '#0b3350', '#69c9ea'],
        ['Computer and Information Technology', 'ICCIT', 'ieee', 'net', '#2f2a12', '#f0cf66'],
        ['Transportation and the Environment', 'APTE', 'springer', 'routes', '#123a34', '#8bd8bf'],
        ['Intelligent Predictive Systems', 'Book', 'springer', 'mesh', '#3a1a12', '#ffab7d']
    ];

    var GENERAL = { ieee: { art: 'net', dark: '#00395c', bright: '#5fc3f5' }, springer: { art: 'mesh', dark: '#0b2545', bright: '#ff9d45' } };

    function plain(s) { return String(s || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase(); }
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function make(a, kind) { return { name: a[0], short: a[1], publisher: PUBLISHERS[a[2]], pub: a[2], art: a[3], dark: a[4], bright: a[5], kind: kind }; }

    /* A venue can carry volume and pages after the name, so compare the start; longest name first. */
    var sorted = JOURNALS.slice().sort(function (a, b) { return b[0].length - a[0].length; });
    function find(venue) {
        var v = plain(venue), i;
        for (i = 0; i < sorted.length; i++) if (v.indexOf(plain(sorted[i][0])) === 0) return make(sorted[i], 'Journal');
        for (i = 0; i < OTHERS.length; i++) if (v.indexOf(plain(OTHERS[i][0])) >= 0) {
            var o = make(OTHERS[i], OTHERS[i][1] === 'Book' ? 'Book' : 'Proceedings'); if (o.kind === 'Book') o.name = 'Intelligent Predictive Systems';
            return o;
        }
        return { name: String(venue || 'Publication'), short: '', publisher: { name: '' }, art: 'lanes', dark: '#0b2545', bright: '#ff9d45', kind: 'Publication' };
    }

    function random(seed) {
        var h = 2166136261; for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
        return function () { h += 0x6D2B79F5; var t = Math.imul(h ^ h >>> 15, 1 | h); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }
    function n(x) { return Math.round(x * 10) / 10; }
    var ART = {
        lanes: function (r) {
            var s = '', c = 90 + r() * 120;
            for (var i = -7; i <= 7; i++) s += '<path d="M' + n(c + i * 5) + ' 175L' + n(c + i * 62) + ' 400" stroke-width="' + (i % 3 ? 1 : 3) + '" opacity="' + (i % 3 ? .4 : .95) + '"' + (i === 0 ? ' stroke-dasharray="16 12"' : '') + '/>';
            return s + '<circle class="f" cx="' + n(c) + '" cy="172" r="30"/>';
        },
        waves: function (r) {
            var s = '', p = r() * 6;
            for (var i = 0; i < 15; i++) {
                var d = ''; for (var x = -10; x <= 310; x += 10) d += (d ? 'L' : 'M') + x + ' ' + n(210 + i * 13 + Math.sin(x / 38 + p + i * .22) * (30 - i * 1.6) * Math.exp(-Math.pow((x - 160) / 130, 2)));
                s += '<path d="' + d + '" stroke-width="' + (i === 5 ? 4 : 1.4) + '" opacity="' + (i === 5 ? 1 : .5) + '"/>';
            }
            return s;
        },
        rings: function (r) {
            var s = '', x = 150 + r() * 90, y = 300;
            for (var i = 1; i < 9; i++) s += '<circle cx="' + n(x) + '" cy="' + y + '" r="' + i * 21 + '" stroke-width="' + (i % 3 ? 1.3 : 7) + '" opacity="' + (i % 3 ? .55 : .8) + '"/>';
            for (i = 0; i < 6; i++) { var a = r() * 6.28, q = 63 * (1 + (i % 2)); s += '<circle class="f" cx="' + n(x + Math.cos(a) * q) + '" cy="' + n(y + Math.sin(a) * q) + '" r="8"/>'; }
            return s;
        },
        net: function (r) {
            var p = [], s = '', i, j;
            for (i = 0; i < 26; i++) p.push([10 + r() * 280, 195 + r() * 195]);
            for (i = 0; i < p.length; i++) for (j = i + 1; j < p.length; j++) if (Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 72) s += '<path d="M' + n(p[i][0]) + ' ' + n(p[i][1]) + 'L' + n(p[j][0]) + ' ' + n(p[j][1]) + '" stroke-width="1.2" opacity=".55"/>';
            p.forEach(function (q, k) { s += '<circle class="f" cx="' + n(q[0]) + '" cy="' + n(q[1]) + '" r="' + (k % 6 ? 4 : 10) + '"/>'; });
            return s;
        },
        skyline: function (r) {
            var s = '';
            for (var x = 0; x < 300;) { var w = 18 + r() * 26, h = 50 + r() * 130; s += '<rect class="f" x="' + n(x) + '" y="' + n(400 - h) + '" width="' + n(w - 4) + '" height="' + n(h) + '" opacity="' + n(.3 + r() * .6) + '"/>'; x += w; }
            return s + '<circle cx="215" cy="228" r="30" stroke-width="3"/>';
        },
        matrix: function (r) {
            var s = '', a = r() * 6;
            for (var x = 0; x < 11; x++) for (var y = 0; y < 8; y++) s += '<circle class="f" cx="' + (15 + x * 27) + '" cy="' + (205 + y * 26) + '" r="' + n(2 + 9 * Math.pow(Math.abs(Math.sin(x * .42 + y * .5 + a)), 2)) + '" opacity=".85"/>';
            return s;
        },
        rays: function (r) {
            var s = '', x = 60 + r() * 180;
            for (var i = 0; i < 31; i++) { var a = Math.PI + i * Math.PI / 30, l = i % 2 ? 230 : 130; s += '<path d="M' + n(x + Math.cos(a) * 60) + ' ' + n(400 + Math.sin(a) * 60) + 'L' + n(x + Math.cos(a) * l) + ' ' + n(400 + Math.sin(a) * l) + '" stroke-width="' + (i % 2 ? 1.5 : 5) + '" opacity="' + (i % 2 ? .6 : .9) + '"/>'; }
            return s + '<circle class="f" cx="' + n(x) + '" cy="400" r="46"/>';
        },
        mesh: function (r) {
            var s = '', g = [], x, y;
            for (y = 0; y < 7; y++) { g.push([]); for (x = 0; x < 9; x++) g[y].push([x * 40 - 10 + (r() - .5) * 20, 200 + y * 34 + (r() - .5) * 18]); }
            for (y = 0; y < 6; y++) for (x = 0; x < 8; x++) { var a = g[y][x], b = g[y][x + 1], c = g[y + 1][x]; s += '<path' + (r() < .22 ? ' class="f"' : '') + ' d="M' + a.map(n).join(' ') + 'L' + b.map(n).join(' ') + 'L' + c.map(n).join(' ') + 'Z" stroke-width="1.2" opacity=".6"/>'; }
            return s;
        },
        arches: function (r) {
            var s = '', w = [100, 75, 60][Math.floor(r() * 3)];
            for (var row = 0; row < 3; row++) for (var x = row % 2 ? -w / 2 : 0; x < 300; x += w) for (var k = 0; k < 3; k++) { var q = w / 2 - 5 - k * 10; if (q > 3) s += '<path d="M' + n(x + w / 2 - q) + ' ' + (270 + row * 65) + 'a' + n(q) + ' ' + n(q) + ' 0 0 1 ' + n(q * 2) + ' 0" stroke-width="' + (k ? 1.4 : 4) + '" opacity="' + (k ? .55 : .9) + '"/>'; }
            return s;
        },
        routes: function (r) {
            var s = '';
            for (var i = 0; i < 5; i++) {
                var y = 215 + i * 36, x1 = 40 + r() * 90, dy = (r() < .5 ? -1 : 1) * 34, x2 = x1 + 34, x3 = x2 + 40 + r() * 60;
                s += '<path d="M-5 ' + y + 'H' + n(x1) + 'L' + n(x2) + ' ' + (y + dy) + 'H' + n(x3) + 'L' + n(x3 + 34) + ' ' + y + 'H305" stroke-width="' + (i === 2 ? 9 : 3.5) + '" opacity="' + (i === 2 ? 1 : .55) + '"/>';
                s += '<circle class="s" cx="' + n(x1 - 12) + '" cy="' + y + '" r="7"/><circle class="s" cx="' + n(x3 - 8) + '" cy="' + (y + dy) + '" r="7"/>';
            }
            return s;
        }
    };

    function logo(p) {
        if (!p || !p.name) return '';
        var mark = p.logo ? '<i class="jc-logo" style="--logo:url(&quot;' + LOGOS + p.logo + '&quot;);--ratio:' + n(p.ratio * 100) / 100 + '"></i>' : '';
        return mark + (p.word ? '<b class="jc-word">' + esc(p.word) + '</b>' : '');
    }
    /* options: line (volume, article number), year, mini (only the short name) */
    function html(j, o) {
        o = o || {};
        if (REAL_COVERS[j.name]) return '<span class="jc' + (o.mini ? ' jc-mini' : '') + '" aria-hidden="true"><span class="jc-face jc-real"><img src="' + esc(new URL('../covers/' + REAL_COVERS[j.name], LOGOS).href) + '" alt="" loading="lazy"></span></span>';
        var brand = BRAND_COVERS[j.name];
        if (brand) {
            var file = function (f) { return esc(new URL('../covers/' + f, LOGOS).href); };
            return '<span class="jc jc-brand' + (o.mini ? ' jc-mini' : '') + '" style="--dark:' + brand.ink + ';--bright:' + j.bright + ';--size:' + (brand.mark ? 8.4 : j.name.length > 40 ? 8 : 10) + 'cqw;--word:' + ((j.publisher.word || '').length > 20 ? 7 : 10) + 'cqw" aria-hidden="true"><span class="jc-face">' +
                (brand.title ? '<img class="jc-title" src="' + file(brand.title) + '" alt="">' :
                    (brand.mark ? '<img class="jc-title jc-mark" src="' + file(brand.mark) + '" alt="">' : '<span class="jc-big">' + logo(j.publisher) + '</span>') + (brand.sub ? '<span class="jc-sub">' + esc(brand.sub) + '</span>' : o.mini ? '' : '<span class="jc-name">' + esc(j.name) + '</span>')) +
                '<span class="jc-panel">' + (brand.tile ? '<img src="' + file(brand.tile) + '" alt="">' : '<svg viewBox="0 200 300 200" preserveAspectRatio="xMidYMax slice">' + ART[j.art](random(j.name)) + '</svg>') + '</span>' +
                (o.mini ? '' : '<span class="jc-foot"><span>' + (brand.foot ? logo(j.publisher) : esc(o.line || j.publisher.name)) + '</span><span>' + esc(o.year || '') + '</span></span>') + '</span></span>';
        }
        /* conferences and books share one general cover per publisher */
        var general = j.kind === 'Proceedings' || j.kind === 'Book', base = GENERAL[j.pub];
        if (general && base) j = Object.assign({}, j, base);
        /* the longest word must fit on one line */
        var title = j.kind === 'Proceedings' ? j.short : j.name, longest = Math.max.apply(null, title.split(' ').map(function (w) { return w.length; }));
        var size = Math.min(80 / (longest * .63), title.length < 22 ? 14 : title.length < 38 ? 11.4 : title.length < 56 ? 9.4 : 8);
        return '<span class="jc' + (o.mini ? ' jc-mini' : '') + (general ? ' jc-general' : '') + '" style="--dark:' + j.dark + ';--bright:' + j.bright + ';--size:' + n(size) + 'cqw;--short:' + n(Math.min(21, 76 / (Math.max(j.short.length, 1) * .74))) + 'cqw" aria-hidden="true"><span class="jc-face">' +
            '<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice">' + ART[j.art](random(general ? j.pub : j.name)) + '</svg>' +
            (o.mini ? (general ? '<span class="jc-big">' + logo(j.publisher) + '</span>' : '<span class="jc-short">' + esc(j.short) + '</span>') :
                (general ? '<span class="jc-big">' + logo(j.publisher) + '</span><span class="jc-sub">' + (j.kind === 'Book' ? 'Book chapter' : 'Conference proceedings') + '</span>' :
                    '<span class="jc-top">' + logo(j.publisher) + '</span><span class="jc-name">' + esc(title) + '</span>') +
                '<span class="jc-foot"><span>' + esc(general && j.kind !== 'Book' ? j.short : o.line || j.publisher.name) + '</span><span>' + esc(o.year || '') + '</span></span>') +
            '</span></span>';
    }
    window.JournalCovers = { find: find, html: html, logo: logo, publishers: PUBLISHERS,
        isJournal: function (s) { var v = plain(s); return JOURNALS.some(function (j) { return plain(j[0]) === v; }); }, plain: plain };
})();
