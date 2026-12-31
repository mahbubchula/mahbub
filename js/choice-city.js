/* The small city on the websites: people choose between car, bus and metro.
   The numbers come from choice-model.js; this file draws the city and runs the controls. */
(function () {
    'use strict';
    var host = document.querySelector('[data-choice-city]'), M = window.ChoiceModel;
    if (!host || !M) return;

    var COLOR = { car: '#ee6a12', bus: '#4a94e0', metro: '#1fa98a' }, NAME = { car: 'Car', bus: 'Bus', metro: 'Metro' };
    var ICON = {
        car: '<path d="M5 16v2M19 16v2M3 12l2-5a2 2 0 0 1 2-1.5h10a2 2 0 0 1 2 1.5l2 5v4H3zM6.5 13.5h.01M17.5 13.5h.01M3.5 11h17"/>',
        bus: '<path d="M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M12 4v7M7 17v2M17 17v2M7.5 14h.01M16.5 14h.01"/>',
        metro: '<path d="M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 11h14M9 14h.01M15 14h.01M8 17l-2 4M16 17l2 4"/>'
    };
    var FACTOR = { time: 'Time on the move', wait: 'Walking and waiting', cost: 'Cost', habit: 'Comfort and habit' };
    var PULL = { time: 'a quick journey', wait: 'little walking and waiting', cost: 'a low price', habit: 'comfort and habit' };
    var PUSH = { time: 'a slow journey', wait: 'walking and waiting', cost: 'a high price', habit: 'less comfort and habit' };
    var SCENES = {
        today: ['Today', {}], buses: ['Better buses', { headway: 4, lane: true }], fares: ['Half-price tickets', { fare: 50 }],
        drive: ['Driving costs double', { drive: 200 }], closed: ['Metro closed', { metro: false }]
    };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var state = Object.assign({}, M.TODAY), base = M.solve(M.TODAY), goal = base, picked = 'car', now = Object.assign({}, base.share), speedNow = base.speed;
    function icon(m) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[m] + '</svg>'; }
    function pct(v) { return Math.round(v * 100) + '%'; }
    /* whole percentages that always add up to 100 */
    function whole(s) {
        var v = M.MODES.map(function (m) { return { m: m, n: Math.floor(s[m] * 100), r: s[m] * 100 % 1 }; }), left = 100 - v.reduce(function (t, x) { return t + x.n; }, 0), out = {};
        v.slice().sort(function (a, b) { return b.r - a.r; }).forEach(function (x, i) { out[x.m] = x.n + (i < left ? 1 : 0); });
        return out;
    }

    host.innerHTML =
        '<div class="cc-scenes" role="group" aria-label="Ready-made situations">' + Object.keys(SCENES).map(function (k) { return '<button type="button" data-scene="' + k + '" aria-pressed="' + (k === 'today') + '">' + SCENES[k][0] + '</button>'; }).join('') + '</div>' +
        '<div class="cc-stage"><canvas role="img" aria-label="Animated drawing of a small city. People walk to a car park, a bus stop and a metro station. The numbers are given in the text below."></canvas>' +
        M.MODES.map(function (m) { return '<span class="cc-pin" data-pin="' + m + '" style="--c:' + COLOR[m] + '" aria-hidden="true">' + icon(m) + NAME[m] + ' <b></b></span>'; }).join('') +
        '<button type="button" class="cc-pause"></button></div>' +
        '<div class="cc-bar" aria-hidden="true">' + M.MODES.map(function (m) { return '<i data-bar="' + m + '" style="background:' + COLOR[m] + '"></i>'; }).join('') + '</div>' +
        '<p class="cc-news" role="status"></p>' +
        '<div class="cc-panels"><div class="cc-panel"><h3>Change the city</h3>' +
        slider('headway', 'A bus comes every', 2, 20, 1) + slider('fare', 'Ticket price', 0, 200, 10) + slider('drive', 'Cost of driving', 50, 250, 10) +
        '<div class="cc-switches"><label><input type="checkbox" data-key="lane"><span></span>Lane only for buses</label><label><input type="checkbox" data-key="metro" checked><span></span>Metro is running</label></div>' +
        '<dl class="cc-facts"><div><dt>Road speed</dt><dd data-fact="speed"></dd></div><div><dt>Average trip</dt><dd data-fact="trip"></dd></div></dl></div>' +
        '<div class="cc-panel"><h3>Why do they choose it?</h3><div class="cc-modes" role="group" aria-label="Show the reasons for">' +
        M.MODES.map(function (m) { return '<button type="button" data-mode="' + m + '" style="--c:' + COLOR[m] + '" aria-pressed="' + (m === 'car') + '">' + icon(m) + '<span>' + NAME[m] + '</span><b></b></button>'; }).join('') + '</div>' +
        '<div class="cc-why"><div class="cc-why-ends"><span>Puts people off</span><span>Attracts people</span></div>' +
        M.FACTORS.map(function (f) { return '<div class="cc-row" data-factor="' + f + '"><span>' + FACTOR[f] + '</span><div class="cc-track"><i></i></div><b></b></div>'; }).join('') + '</div><p class="cc-reason"></p></div></div>' +
        '<p class="cc-note">A simplified teaching model (multinomial logit with road congestion). The values are made up to show how choice works. They are not results from ' + (host.dataset.choiceCity === 'lab' ? 'our' : 'my') + ' studies. Each bar compares one choice with the average of the choices that are open, in the points the model uses.</p>';

    function slider(key, label, min, max, step) { return '<label class="cc-slider"><span>' + label + '</span><output></output><input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '"></label>'; }
    function $(s) { return host.querySelector(s); }
    function $$(s) { return Array.prototype.slice.call(host.querySelectorAll(s)); }

    /* ---------- numbers and words ---------- */
    var SHOW = {
        headway: function (v) { return v + ' min'; },
        fare: function (v) { return v === 0 ? 'Free' : v === 100 ? 'As today' : v + '% of today'; },
        drive: function (v) { return v === 100 ? 'As today' : v + '% of today'; }
    };
    function news() {
        var a = whole(base.share), b = whole(goal.share), d = b.car - a.car, sp = Math.round(goal.speed), s0 = Math.round(base.speed);
        if (Object.keys(M.TODAY).every(function (k) { return state[k] === M.TODAY[k]; })) return 'Today, ' + a.car + ' of every 100 people drive, and the road moves at ' + s0 + ' km/h. Change something and see who switches.';
        var cars = d === 0 ? 'The number of people driving stays the same' : (d < 0 ? 'Fewer' : 'More') + ' people drive: ' + b.car + ' of every 100, not ' + a.car;
        return cars + '. The road ' + (sp === s0 ? 'still moves at ' + sp : (sp > s0 ? 'speeds up from ' : 'slows down from ') + s0 + ' to ' + sp) + ' km/h.';
    }
    function reason() {
        if (picked === 'metro' && !state.metro) return 'The metro is closed, so nobody can choose it now.';
        var w = M.why(state, goal, picked), f = M.FACTORS.slice().sort(function (a, b) { return w[b] - w[a]; }), up = f[0], down = f[f.length - 1], n = NAME[picked].toLowerCase();
        return (w[up] >= .05 ? 'The main reason to choose the ' + n + ': <strong>' + PULL[up] + '</strong>.' : 'Nothing makes the ' + n + ' stand out now.') + (w[down] <= -.05 ? ' The main drawback: <strong>' + PUSH[down] + '</strong>.' : '');
    }
    function paintNumbers() {
        var v = whole(now);
        M.MODES.forEach(function (m) {
            var closed = m === 'metro' && !state.metro, t = closed ? 'Closed' : v[m] + '%';
            $('[data-pin=' + m + '] b').textContent = t; $('[data-mode=' + m + '] b').textContent = t; $('[data-bar=' + m + ']').style.width = now[m] * 100 + '%';
        });
        $('[data-fact=speed]').textContent = Math.round(speedNow) + ' km/h';
    }
    function refresh() {
        goal = M.solve(state);
        $$('input[type=range]').forEach(function (i) {
            var v = state[i.dataset.key], t = SHOW[i.dataset.key](v); i.value = v; i.previousElementSibling.textContent = t; i.setAttribute('aria-valuetext', t);
            i.style.setProperty('--p', (v - i.min) / (i.max - i.min) * 100 + '%');
        });
        $$('input[type=checkbox]').forEach(function (i) { i.checked = state[i.dataset.key]; });
        $$('[data-scene]').forEach(function (b) { var o = Object.assign({}, M.TODAY, SCENES[b.dataset.scene][1]); b.setAttribute('aria-pressed', Object.keys(o).every(function (k) { return o[k] === state[k]; })); });
        $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === picked); });
        $('[data-fact=trip]').textContent = Math.round(goal.trip) + ' min';
        var shut = picked === 'metro' && !state.metro, w = shut ? null : M.why(state, goal, picked);
        $$('.cc-row').forEach(function (r) {
            var x = w ? w[r.dataset.factor] : 0, len = Math.min(1, Math.abs(x) / 2) * 50, bar = r.querySelector('i');
            bar.style.width = len + '%'; bar.style.left = (x < 0 ? 50 - len : 50) + '%'; bar.className = x < 0 ? 'is-minus' : '';
            r.querySelector('b').textContent = shut ? '–' : (x >= .05 ? '+' : x <= -.05 ? '−' : '') + Math.abs(x).toFixed(1);
        });
        $('.cc-reason').innerHTML = reason();
        clearTimeout(refresh.t); refresh.t = setTimeout(function () { $('.cc-news').textContent = news(); }, refresh.t ? 350 : 0);
        /* paused, or the picture is off screen: show the result at once */
        if (!playing || !seen) { now = Object.assign({}, goal.share); speedNow = goal.speed; }
        if (!playing && W) { settle(); draw(); }
        paintNumbers();
    }

    /* ---------- the city ---------- */
    var canvas = $('canvas'), g = canvas.getContext('2d'), stage = $('.cc-stage'), back = document.createElement('canvas'), front = document.createElement('canvas');
    var W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0, playing = false, seen = false, last = 0, clock = 0;
    var ROAD = 42, LANES = [-27, 0, 27], END = 620, GATE = { car: -215, bus: -20, metro: 165 }, WALK = 72, RAIL = -112, DECK = 50;
    var cars = [], people = [], trains = [], due = [0, 0, 0], busDue = 2, manDue = 0, trainDue = 1;

    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function X(x, y) { return ox + (x - y) * k; }
    function Y(x, y, z) { return oy + ((x + y) * .5 - (z || 0)) * k; }
    function poly(c, pts, fill) { c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X(p[0], p[1]), Y(p[0], p[1], p[2])); }); c.closePath(); c.fillStyle = fill; c.fill(); }
    /* a box seen from above: top, left side (faces y) and right side (faces x) */
    function box(c, x, y, z, w, d, h, top, left, right) {
        poly(c, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left);
        poly(c, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right);
        poly(c, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top);
    }
    function mix(a, b, t) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }) + ')'; }
    var FAR = [8, 28, 55];
    function building(c, x, y, w, d, h, fade) {
        var T = mix([52, 92, 142], FAR, fade), L = mix([27, 58, 100], FAR, fade), R = mix([17, 40, 74], FAR, fade), i, j, n, lit;
        box(c, x, y, 0, w, d, h, T, L, R);
        for (j = 9; j < h - 7; j += 11) {
            for (i = 6, n = w - 9; i < n; i += 10) { lit = rnd(); if (lit > .42) poly(c, [[x + i, y + d, j], [x + i + 5, y + d, j], [x + i + 5, y + d, j + 6], [x + i, y + d, j + 6]], lit > .7 ? 'rgba(255,190,110,' + (.85 - fade * .6) * lit + ')' : 'rgba(150,190,235,' + (.24 - fade * .15) + ')'); }
            for (i = 6, n = d - 9; i < n; i += 10) { lit = rnd(); if (lit > .5) poly(c, [[x + w, y + i, j], [x + w, y + i + 5, j], [x + w, y + i + 5, j + 6], [x + w, y + i, j + 6]], lit > .78 ? 'rgba(255,170,85,' + (.7 - fade * .5) * lit + ')' : 'rgba(150,190,235,' + (.16 - fade * .1) + ')'); }
        }
        var roof = rnd();
        if (h > 60 && roof > .35) box(c, x + w * .25, y + d * .25, h, w * .42, d * .42, 9, mix([66, 110, 164], FAR, fade), L, R);
        if (h > 120 && roof > .5) { c.strokeStyle = 'rgba(200,215,235,' + (.7 - fade * .5) + ')'; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(X(x + w / 2, y + d / 2), Y(x + w / 2, y + d / 2, h)); c.lineTo(X(x + w / 2, y + d / 2), Y(x + w / 2, y + d / 2, h + 34)); c.stroke(); dot(c, x + w / 2, y + d / 2, h + 34, 2.2, '#ff7a3c'); }
    }
    function dot(c, x, y, z, r, fill) { c.beginPath(); c.arc(X(x, y), Y(x, y, z), r * k, 0, 7); c.fillStyle = fill; c.fill(); }
    function flat(c, x, y, rx, fill) { c.beginPath(); c.ellipse(X(x, y), Y(x, y), rx * k, rx * k * .5, 0, 0, 7); c.fillStyle = fill; c.fill(); }
    function tree(c, x, y, s) { flat(c, x + 3, y + 3, 8 * s, 'rgba(0,0,0,.25)'); box(c, x - 1, y - 1, 0, 2, 2, 7 * s, '#5b4632', '#5b4632', '#47372a'); dot(c, x, y, 13 * s, 7.5 * s, '#1d6b62'); dot(c, x - 1.5, y - 1.5, 16 * s, 5 * s, '#2f8c7c'); }
    function lamp(c, x, y) { box(c, x, y, 0, 1.4, 1.4, 30, '#7f96b5', '#5a7397', '#46608a'); var r = c.createRadialGradient(X(x, y), Y(x, y, 30), 0, X(x, y), Y(x, y, 30), 26 * k); r.addColorStop(0, 'rgba(255,200,125,.6)'); r.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = r; c.fillRect(X(x, y) - 26 * k, Y(x, y, 30) - 26 * k, 52 * k, 52 * k); dot(c, x, y, 30, 2, '#ffe2b8'); }
    function dash(c, y, color, w, pattern) { c.strokeStyle = color; c.lineWidth = w * k; c.setLineDash(pattern.map(function (p) { return p * k; })); c.beginPath(); c.moveTo(X(-END, y), Y(-END, y)); c.lineTo(X(END, y), Y(END, y)); c.stroke(); c.setLineDash([]); }

    function drawBack() {
        var c = back.getContext('2d'), x, y, r, sky;
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); seed = 11;
        sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a2140'); sky.addColorStop(1, '#0f2d52'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
        /* city blocks behind the railway, far ones first */
        for (y = -820; y <= -190; y += 105) for (x = -END - 260; x < END + 260; x += 105) {
            poly(c, [[x, y], [x + 88, y], [x + 88, y + 88], [x, y + 88]], '#12335c');
        }
        for (var s = -1700; s < 500; s += 105) for (x = -END - 260; x < END + 260; x += 105) {
            y = s - x; y = Math.round(y / 105) * 105 - 85; if (y < -820 || y > -190 || Math.abs(x + y + 85 - s) > 53) continue;
            r = rnd(); var fade = Math.min(.8, Math.max(0, (-y - 190) / 640)), near = y > -200;
            if (r < .13) { tree(c, x + 25, y + 25, 1.3); tree(c, x + 58, y + 36, 1.1); tree(c, x + 36, y + 62, 1.2); }
            else if (r < .45) { building(c, x + 8, y + 8, 34, 68, 34 + rnd() * (near ? 45 : 90), fade); building(c, x + 50, y + 12, 30, 58, 28 + rnd() * (near ? 40 : 70), fade); }
            else building(c, x + 10, y + 10, 62, 62, 46 + rnd() * rnd() * (near ? 90 : 210), fade);
        }
        /* railway on columns */
        poly(c, [[-END, -190 + 88], [END, -190 + 88], [END, -ROAD - 6], [-END, -ROAD - 6]], '#143660');
        for (x = -END + 30; x < END; x += 92) { flat(c, x + 5, RAIL + 12, 14, 'rgba(0,0,0,.28)'); box(c, x, RAIL + 4, 0, 9, 14, DECK - 5, '#6f88aa', '#46618a', '#34507a'); }
        box(c, -END, RAIL - 4, DECK - 6, END * 2, 34, 6, '#5f7aa0', '#3d5880', '#34507a');
        dash2(c, RAIL + 6, DECK, 'rgba(10,25,50,.55)', 1.6); dash2(c, RAIL + 15, DECK, 'rgba(10,25,50,.55)', 1.6);
        /* station platform and roof frame */
        box(c, GATE.metro - 75, RAIL - 12, DECK, 150, 9, 6, '#8ba3c2', '#4c6a96', '#3a5680');
        /* pavement, road */
        poly(c, [[-END, -ROAD - 6], [END, -ROAD - 6], [END, 260], [-END, 260]], '#1b426f');
        poly(c, [[-END, -ROAD - 6], [END, -ROAD - 6], [END, ROAD + 6], [-END, ROAD + 6]], '#2b5789');
        poly(c, [[-END, -ROAD], [END, -ROAD], [END, ROAD], [-END, ROAD]], '#0c1d36');
        for (x = -END; x < END; x += 24) poly(c, [[x, 56], [x + 23, 56], [x + 23, 90], [x, 90]], x / 24 % 2 ? '#224c7c' : '#1f4775');
        for (x = -560; x < END; x += 140) lamp(c, x, -ROAD - 9);
        /* car park */
        poly(c, [[GATE.car - 62, 94], [GATE.car + 62, 94], [GATE.car + 62, 142], [GATE.car - 62, 142]], '#102743');
        for (x = -58; x <= 58; x += 23) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(X(GATE.car + x, 98), Y(GATE.car + x, 98)); c.lineTo(X(GATE.car + x, 138), Y(GATE.car + x, 138)); c.stroke(); }
    }
    function dash2(c, y, z, color, w) { c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.moveTo(X(-END, y), Y(-END, y, z)); c.lineTo(X(END, y), Y(END, y, z)); c.stroke(); }
    function drawFront() {
        var c = front.getContext('2d'), x, i;
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); seed = 23;
        /* parked cars */
        [-46, -23, 23].forEach(function (d, j) { car(c, GATE.car + d + 1, 118, ['#a9bdd6', '#5d7fae', '#dfe7f2'][j], true); });
        /* bus shelter */
        x = GATE.bus; [-26, 24].forEach(function (d) { box(c, x + d, 56, 0, 2, 2, 24, '#9db4d2', '#6d8bb3', '#56749d'); });
        c.globalAlpha = .5; poly(c, [[x - 26, 56, 4], [x + 26, 56, 4], [x + 26, 56, 22], [x - 26, 56, 22]], '#7fb2ea'); c.globalAlpha = 1;
        box(c, x - 30, 52, 24, 60, 18, 3, '#4a94e0', '#2d6cae', '#245a94');
        /* stairs and bridge to the metro platform */
        x = GATE.metro; box(c, x - 9, 56, 0, 18, 18, DECK, '#7fc9b8', '#1b8a72', '#146b59');
        for (i = 6; i < DECK - 6; i += 9) poly(c, [[x - 5, 74, i], [x + 5, 74, i], [x + 5, 74, i + 5], [x - 5, 74, i + 5]], 'rgba(255,225,175,.85)');
        c.globalAlpha = .93; box(c, x - 7, RAIL + 30, DECK, 14, 56 - RAIL - 26, 4, '#9ec4d8', '#4f7ea8', '#3f6a94'); c.globalAlpha = 1;
        box(c, x - 11, 54, DECK, 22, 22, 13, '#1fa98a', '#17806a', '#126756');
        /* trees and low houses in front, never high enough to hide the road */
        for (x = -600; x < END; x += 47) if (Math.abs(x - GATE.car) > 80) tree(c, x, 101, .95);
        for (var s = -560; s < 1200; s += 82) for (x = -560; x < END; x += 82) {
            var y = s - x; y = 160 + Math.round((y - 160) / 82) * 82; if (y < 160 || y > 640 || Math.abs(x + y - s) > 41) continue;
            var r = rnd(), top = (y - 78) * .42; if (r < .2) { tree(c, x + 20, y + 20, 1.2); tree(c, x + 46, y + 36, 1); } else building(c, x + 6, y + 6, 58, 54, Math.min(top, 22 + r * 60), 0);
        }
        /* soft edges */
        var e = c.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(6,24,48,.55)'); e.addColorStop(.22, 'rgba(6,24,48,0)'); e.addColorStop(.8, 'rgba(6,24,48,0)'); e.addColorStop(1, 'rgba(6,24,48,.7)'); c.fillStyle = e; c.fillRect(0, 0, W, H);
        e = c.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(6,24,48,.65)'); e.addColorStop(.12, 'rgba(6,24,48,0)'); e.addColorStop(.88, 'rgba(6,24,48,0)'); e.addColorStop(1, 'rgba(6,24,48,.65)'); c.fillStyle = e; c.fillRect(0, 0, W, H);
    }

    /* ---------- things that move ---------- */
    function shade(hex, f) { var n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(Math.max(0, Math.min(255, v * f))); }) + ')'; }
    var tones = {}; function tone(h) { return tones[h] || (tones[h] = [shade(h, 1.12), shade(h, .8), shade(h, .62)]); }
    function car(c, x, y, color, parked) {
        var t = tone(color);
        if (parked) { flat(c, x + 9, y + 2, 15, 'rgba(0,0,0,.3)'); box(c, x + 3, y - 14, 2, 13, 27, 6, t[0], t[1], t[2]); box(c, x + 4, y - 7, 8, 11, 14, 5, t[0], '#17304f', '#0f2540'); return; }
        flat(c, x, y + 2, 17, 'rgba(0,0,0,.4)');
        box(c, x - 14, y - 6.5, 2, 28, 13, 6, t[0], t[1], t[2]); box(c, x - 9, y - 5.5, 8, 16, 11, 5, t[0], '#17304f', '#22466f');
        dot(c, x + 14, y - 3.5, 5, 1.3, '#fff3d6'); dot(c, x + 14, y + 4, 5, 1.3, '#fff3d6');
    }
    function beam(c, x, y, len) { var a = X(x + 14, y), b = Y(x + 14, y), r = c.createRadialGradient(a, b, 0, a, b, len * k); r.addColorStop(0, 'rgba(255,225,165,.3)'); r.addColorStop(1, 'rgba(255,225,165,0)'); poly(c, [[x + 14, y - 4], [x + 14 + len, y - 11], [x + 14 + len, y + 11], [x + 14, y + 4]], r); }
    function bus(c, x, y) {
        flat(c, x, y + 3, 36, 'rgba(0,0,0,.4)'); box(c, x - 34, y - 8, 3, 68, 16, 19, '#79b4f0', '#3b82cc', '#2a66a6');
        for (var i = -30; i < 30; i += 10) poly(c, [[x + i, y + 8, 12], [x + i + 7.5, y + 8, 12], [x + i + 7.5, y + 8, 19], [x + i, y + 8, 19]], '#ffe0ae');
        poly(c, [[x + 34, y - 6, 11], [x + 34, y + 6, 11], [x + 34, y + 6, 19], [x + 34, y - 6, 19]], '#cfe6ff'); dot(c, x + 34, y - 5, 6, 1.5, '#fff3d6'); dot(c, x + 34, y + 5, 6, 1.5, '#fff3d6');
    }
    function train(c, x, y) {
        for (var n = 3; n >= 0; n--) { var a = x - n * 58; box(c, a - 55, y - 8, DECK + 1, 55, 16, 18, '#e4eef6', '#c3d3e4', '#9fb4cc'); poly(c, [[a - 55, y + 8, DECK + 4], [a, y + 8, DECK + 4], [a, y + 8, DECK + 8], [a - 55, y + 8, DECK + 8]], COLOR.metro); for (var i = 5; i < 50; i += 12) poly(c, [[a - 55 + i, y + 8, DECK + 10], [a - 47 + i, y + 8, DECK + 10], [a - 47 + i, y + 8, DECK + 16], [a - 55 + i, y + 8, DECK + 16]], '#ffdca6'); }
        dot(c, x, y - 4, DECK + 6, 1.7, '#fff3d6'); dot(c, x, y + 5, DECK + 6, 1.7, '#fff3d6');
    }
    function person(c, p) { var hop = Math.abs(Math.sin(p.t * 9)) * 1.4; flat(c, p.x, p.y, 3.6, 'rgba(0,0,0,.35)'); var a = X(p.x, p.y), b = Y(p.x, p.y, 0) - hop * k; c.lineCap = 'round'; c.strokeStyle = COLOR[p.m]; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(a, b - 3 * k); c.lineTo(a, b - 9 * k); c.stroke(); c.beginPath(); c.arc(a, b - 14 * k, 2.8 * k, 0, 7); c.fillStyle = '#ffe3c8'; c.fill(); }

    function pick() { var r = Math.random(); return r < now.car ? 'car' : r < now.car + now.bus ? 'bus' : 'metro'; }
    var PAINT = ['#ee6a12', '#ee6a12', '#f4934e', '#dfe7f2', '#d95f0c', '#f4934e'];
    function step(dt) {
        clock += dt;
        var e = 1 - Math.exp(-dt / .9), free = speedNow * 4.1, i, j, v, lead, gap;
        M.MODES.forEach(function (m) { now[m] += (goal.share[m] - now[m]) * e; }); speedNow += (goal.speed - speedNow) * e;
        /* new cars and buses at the start of the road */
        var open = state.lane ? 2 : 3;
        for (i = 0; i < 3; i++) {
            due[i] -= dt;
            if (due[i] <= 0) { if (i < open && room(i, 40)) cars.push({ x: -END, lane: i, v: free, c: PAINT[Math.random() * 6 | 0], f: .92 + Math.random() * .16, len: 28 }); due[i] = open / (3 * Math.max(.04, now.car) * 1.25) * (.7 + Math.random() * .6); }
        }
        busDue -= dt; if (busDue <= 0 && room(2, 75)) { cars.push({ x: -END, lane: 2, v: free, bus: true, f: 1, len: 68, stop: 1.7 }); busDue = Math.max(2.2, state.headway * .75); }
        /* each driver follows the vehicle ahead (Intelligent Driver Model) */
        cars.sort(function (a, b) { return b.x - a.x; });
        for (i = 0; i < cars.length; i++) {
            v = cars[i]; lead = null; for (j = i - 1; j >= 0; j--) if (cars[j].lane === v.lane) { lead = cars[j]; break; }
            var want = (v.lane === 2 && state.lane ? 112 : free) * v.f, brake = 0;
            if (lead) { gap = Math.max(1, lead.x - v.x - (lead.len + v.len) / 2); brake = Math.pow((9 + v.v * .32 + v.v * (v.v - lead.v) / 130) / gap, 2); }
            if (v.bus && v.stop > 0) { gap = GATE.bus - v.x; if (gap < 1.5) { v.v = 0; v.stop -= dt; continue; } if (gap < 130) brake = Math.max(brake, Math.pow((1 + v.v * v.v / 105) / gap, 2)); }
            v.v = Math.max(0, v.v + 70 * dt * Math.max(-4, 1 - Math.pow(v.v / Math.max(8, want), 4) - brake));
            if (v.bus && v.stop > 0 && v.v < 5) v.v = 5;
            v.x += v.v * dt;
        }
        cars = cars.filter(function (v) { return v.x < END + 40; });
        /* people walk to what they chose */
        manDue -= dt; if (manDue <= 0) { var m = pick(), from = Math.random() < .5; people.push({ m: m, x: GATE[m] + (from ? -1 : 1) * (110 + Math.random() * 90), y: WALK - 8 + Math.random() * 20, to: GATE[m] + (Math.random() - .5) * 26, t: Math.random() * 3, s: 26 + Math.random() * 12 }); manDue = .13; }
        people.forEach(function (p) { var d = p.to - p.x; p.t += dt; if (Math.abs(d) > 2) p.x += Math.sign(d) * p.s * dt; else p.done = true; });
        people = people.filter(function (p) { return !p.done; });
        /* trains stop at the station */
        trainDue -= dt; if (trainDue <= 0) { if (state.metro) trains.push({ x: -END, v: 190, stop: 1.6 }); trainDue = 8.5; }
        trains.forEach(function (t) { var g2 = GATE.metro + 115 - t.x; if (t.stop > 0 && g2 < 180) { t.v = Math.max(0, Math.min(t.v, Math.sqrt(Math.max(0, g2 * 200)))); if (g2 < 2) { t.v = 0; t.stop -= dt; } else t.v = Math.max(t.v, 14); } else t.v = Math.min(190, t.v + 90 * dt); t.x += t.v * dt; });
        trains = trains.filter(function (t) { return t.x < END + 300; });
    }
    function room(lane, need) { return cars.every(function (v) { return v.lane !== lane || v.x > -END + need; }); }
    function settle() { var s = Object.assign({}, now), v = speedNow; cars = []; people = []; trains = []; due = [0, .4, .8]; busDue = 1; trainDue = 1; for (var i = 0; i < 700; i++) step(.05); now = s; speedNow = v; if (!playing) { now = Object.assign({}, goal.share); speedNow = goal.speed; } }

    function draw() {
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (state.lane) { poly(g, [[-END, 14], [END, 14], [END, ROAD - 1], [-END, ROAD - 1]], '#1d4f85'); dash(g, 14, 'rgba(255,255,255,.85)', 2, []); } else dash(g, 13.5, 'rgba(255,255,255,.45)', 1.6, [22, 20]);
        dash(g, -13.5, 'rgba(255,255,255,.45)', 1.6, [22, 20]);
        trains.forEach(function (t) { train(g, t.x, RAIL + 11); });
        cars.forEach(function (v) { beam(g, v.bus ? v.x + 20 : v.x, LANES[v.lane], 44); });
        cars.slice().sort(function (a, b) { return a.x + LANES[a.lane] - b.x - LANES[b.lane]; }).forEach(function (v) { (v.bus ? bus : car)(g, v.x, LANES[v.lane], v.c); });
        people.sort(function (a, b) { return a.x + a.y - b.x - b.y; }).forEach(function (p) { person(g, p); });
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(front, 0, 0);
    }
    function size() {
        var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === W && h === H)) return;
        W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1); k = Math.max(.62, Math.min(1.12, w / 1010)); if (w < 620) k = Math.max(.5, w / 610);
        ox = W * .5 + 95 * k; oy = H * .56 - 18 * k;
        [canvas, back, front].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
        drawBack(); drawFront();
        var up = { car: 34, bus: 46, metro: 78 }, at = { car: 118, bus: 62, metro: 65 };
        M.MODES.forEach(function (m) { var p = $('[data-pin=' + m + ']'); var px = X(GATE[m], at[m]), half = p.offsetWidth / 2 + 10, left = Math.max(half, Math.min(W - half, px)); p.style.left = left + 'px'; p.style.setProperty('--tip', px - left + 'px'); p.style.top = Y(GATE[m], at[m], up[m]) + 'px'; });
        if (!cars.length) settle(); draw();
    }
    function frame(t) {
        if (!playing || !seen) { last = 0; return; }
        var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; step(dt); draw();
        if ((frame.n = (frame.n || 0) + 1) % 6 === 0) paintNumbers();
        requestAnimationFrame(frame);
    }
    function play(on) { var start = on && !playing; playing = on; $('.cc-pause').innerHTML = on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>Pause' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>Play'; if (start && seen) { last = 0; requestAnimationFrame(frame); } }

    /* ---------- controls ---------- */
    host.addEventListener('input', function (e) { var key = e.target.dataset.key; if (!key) return; state[key] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; refresh(); });
    host.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.scene) { state = Object.assign({}, M.TODAY, SCENES[b.dataset.scene][1]); refresh(); }
        else if (b.dataset.mode) { picked = b.dataset.mode; refresh(); }
        else if (b.classList.contains('cc-pause')) play(!playing);
    });
    new ResizeObserver(size).observe(stage);
    new IntersectionObserver(function (es) { var was = seen; seen = es[es.length - 1].isIntersecting; if (seen && !was && playing) { last = 0; requestAnimationFrame(frame); } }, { threshold: .05 }).observe(stage);
    paintNumbers(); size(); refresh(); play(!reduce);
})();
