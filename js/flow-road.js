/* ==========================================================================
   Living road: the lab's infinity mark as a small working traffic simulation.
   Cars follow the Intelligent Driver Model (Treiber, Hennecke & Helbing, 2000)
   on one closed loop. The same file is used on the personal and the lab site.
   Usage: <div class="flow" data-flow></div>
   ========================================================================== */
(function (root) {
    'use strict';

    /* ---------- model (no drawing, so it can be tested on its own) ---------- */
    var ROAD = 260, CAR = 4.5;                       // metres
    var HUMAN = { v0: 11, T: 1.0, a: 0.6, b: 1.5, s0: 2 };
    var SMART = { v0: 11, T: 1.0, a: 2.4, b: 1.5, s0: 2 };   // reacts sooner and more smoothly

    function Model(count, smartShare) {
        this.time = 0;
        this.cars = [];
        for (var i = 0; i < count; i++) {
            this.cars.push({ x: i * ROAD / count, v: 0, acc: 0, smart: false, brake: 0 });
        }
        var v = this.equilibrium();
        this.cars.forEach(function (c) { c.v = v; });
        this.setSmart(smartShare || 0);
    }
    /* speed at which evenly spaced cars neither gain nor lose speed */
    Model.prototype.equilibrium = function () {
        var gap = ROAD / this.cars.length - CAR, lo = 0, hi = HUMAN.v0;
        for (var i = 0; i < 40; i++) {
            var v = (lo + hi) / 2, s = HUMAN.s0 + v * HUMAN.T;
            if (1 - Math.pow(v / HUMAN.v0, 4) - Math.pow(s / gap, 2) > 0) lo = v; else hi = v;
        }
        return lo;
    };
    /* spread smart cars evenly along the queue */
    Model.prototype.setSmart = function (share) {
        var n = this.cars.length, k = Math.round(n * share);
        this.cars.forEach(function (c, i) {
            c.smart = Math.floor((i + 1) * k / n) > Math.floor(i * k / n);
        });
    };
    Model.prototype.brake = function (i, seconds) { this.cars[i].brake = seconds || 2.5; };
    Model.prototype.step = function (dt) {
        var cars = this.cars, n = cars.length, i, c, lead, gap, p, dv, want;
        for (i = 0; i < n; i++) {
            c = cars[i]; lead = cars[(i + 1) % n]; p = c.smart ? SMART : HUMAN;
            gap = Math.max(0.1, ((lead.x - c.x + ROAD) % ROAD || ROAD) - CAR);
            dv = c.v - lead.v;
            want = p.s0 + Math.max(0, c.v * p.T + c.v * dv / (2 * Math.sqrt(p.a * p.b)));
            c.acc = p.a * (1 - Math.pow(c.v / p.v0, 4) - Math.pow(want / gap, 2));
            if (c.brake > 0) { c.acc = Math.min(c.acc, -4); c.brake -= dt; }
            c.acc = Math.max(-8, c.acc);
        }
        for (i = 0; i < n; i++) {
            c = cars[i];
            var v = Math.max(0, c.v + c.acc * dt);
            c.x = (c.x + (c.v + v) / 2 * dt) % ROAD;
            c.v = v;
        }
        this.time += dt;
    };
    Model.prototype.stats = function () {
        var n = this.cars.length, sum = 0, slow = 0, min = 99;
        this.cars.forEach(function (c) { sum += c.v; if (c.v < 1.5) slow++; min = Math.min(min, c.v); });
        return { mean: sum / n, slow: slow, min: min };
    };

    if (typeof module !== 'undefined' && module.exports) { module.exports = { Model: Model, ROAD: ROAD, CAR: CAR }; return; }
    /* ---------- drawing ---------- */
    var SPEEDUP = 2, STEP = 1 / 30, TAU = Math.PI * 2;
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SLOW = [249, 115, 22], FAST = [196, 219, 246];

    function speedColour(v) {
        var k = Math.min(1, Math.max(0, v / 7.5));
        return 'rgb(' + SLOW.map(function (c, i) { return Math.round(c + (FAST[i] - c) * k); }).join(',') + ')';
    }
    function fit(canvas) {
        var dpr = Math.min(2, root.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx: ctx, w: w, h: h, dpr: dpr };
    }
    /* infinity curve sampled at equal distances, so metres map evenly to pixels */
    function buildPath(w, h) {
        var N = 2400, pad = Math.max(20, w * 0.055), a = w / 2 - pad, raw = [], len = [0], i, t, d;
        var ky = Math.min(1.42, (h / 2 - pad) / (a * 0.3536));
        for (i = 0; i <= N; i++) {
            t = i / N * TAU; d = 1 + Math.sin(t) * Math.sin(t);
            raw.push([w / 2 + a * Math.cos(t) / d, h / 2 - ky * a * Math.sin(t) * Math.cos(t) / d]);
            if (i) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
        }
        var total = len[N], M = 1040, pts = [], j = 0;
        for (i = 0; i < M; i++) {
            var want = i / M * total;
            while (len[j + 1] < want) j++;
            var k = (want - len[j]) / (len[j + 1] - len[j]);
            pts.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * k, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * k]);
        }
        return { pts: pts, scale: total / ROAD, M: M };
    }
    function at(path, metres) {
        var f = ((metres / ROAD) % 1 + 1) % 1 * path.M, i = Math.floor(f), p = path.pts[i % path.M], q = path.pts[(i + 1) % path.M], k = f - i;
        return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    }

    function Flow(host) {
        var full = host.dataset.flow !== 'hero';
        host.classList.add('flow', full ? 'flow-full' : 'flow-hero');
        host.innerHTML =
            '<div class="flow-stage"><canvas class="flow-road" role="img" aria-label="Animated traffic simulation: cars driving on an infinity-shaped road. Orange cars are slow, pale blue cars are moving freely."></canvas>' +
            '<p class="flow-hint">Tap any car to make it brake</p></div>' +
            '<div class="flow-panel">' +
            '<div class="flow-read"><div><b data-r="speed">0</b><span>km/h average</span></div><div><b data-r="slow">0</b><span>cars almost stopped</span></div><p data-r="state" aria-live="polite"></p></div>' +
            '<div class="flow-ctl"><label><span>Cars on the road <output data-o="n"></output></span><input type="range" min="10" max="26" step="1" value="18" data-c="n"></label>' +
            '<label><span>Fast-reacting cars <output data-o="s"></output></span><input type="range" min="0" max="100" step="25" value="0" data-c="s"></label></div>' +
            '<div class="flow-btns"><button type="button" class="flow-btn flow-go" data-b="brake">Brake one car</button><button type="button" class="flow-btn" data-b="reset">Restart</button><button type="button" class="flow-btn" data-b="pause" aria-pressed="false">Pause</button></div></div>' +
            (full ? '<figure class="flow-strip"><figcaption><b>The jam, drawn over time.</b> Every line is one car. Orange stretches are cars standing still, and the jam moves backwards while cars drive forwards.</figcaption><canvas role="img" aria-label="Time and position chart of every car in the simulation"></canvas><div class="flow-axis"><span>45 seconds ago</span><span>Now</span></div></figure>' : '') +
            '<p class="flow-note">A simplified simulation (Intelligent Driver Model), shown at twice real speed. It is not study data.</p>';

        var q = function (s) { return host.querySelector(s); };
        var road = q('.flow-road'), strip = q('.flow-strip canvas');
        var R, S, path, model, last = 0, acc = 0, playing = !reduce, visible = false, touched = false, col = 0, prevY = [], lastRead = 0;
        var inN = q('[data-c=n]'), inS = q('[data-c=s]');

        function restart() {
            model = new Model(+inN.value, inS.value / 100);
            prevY = []; labels(); if (strip) clearStrip(); draw(); read(true);
        }
        function labels() { q('[data-o=n]').textContent = inN.value; q('[data-o=s]').textContent = inS.value + '%'; }
        function clearStrip() { S.ctx.clearRect(0, 0, S.w, S.h); }
        function size() {
            R = fit(road); path = buildPath(R.w, R.h);
            if (strip) { S = fit(strip); prevY = []; }
        }

        function strokeRange(from, to, width, colour, dash, cap) {
            var c = R.ctx, i; c.beginPath();
            for (i = from; i <= to; i++) { var p = path.pts[((i % path.M) + path.M) % path.M]; if (i === from) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }
            c.lineWidth = width; c.strokeStyle = colour; c.lineCap = cap || 'butt'; c.lineJoin = 'round'; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
        }
        function car(c) {
            var len = CAR * path.scale, w = Math.max(5, len * 0.46), a = at(path, c.x - CAR), b = at(path, c.x), x = R.ctx;
            x.save(); x.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
            if (c.acc < -0.6 || c.v < 0.4) { x.fillStyle = 'rgba(255,72,48,.55)'; x.beginPath(); x.arc(-len / 2, 0, w * 0.75, 0, TAU); x.fill(); }
            x.fillStyle = speedColour(c.v); x.beginPath();
            if (x.roundRect) x.roundRect(-len / 2, -w / 2, len, w, w * 0.36); else x.rect(-len / 2, -w / 2, len, w);
            x.fill();
            x.fillStyle = 'rgba(6,24,48,.62)'; x.fillRect(len * 0.08, -w * 0.34, len * 0.17, w * 0.68);
            if (c.smart) { x.fillStyle = '#061830'; x.beginPath(); x.arc(-len * 0.16, 0, w * 0.3, 0, TAU); x.fill(); x.fillStyle = '#5eead4'; x.beginPath(); x.arc(-len * 0.16, 0, w * 0.18, 0, TAU); x.fill(); }
            x.restore();
        }
        function draw() {
            var c = R.ctx, M = path.M, wide = Math.max(15, path.scale * 4.6), q1 = M / 4, span = Math.round(M * 0.045);
            c.clearRect(0, 0, R.w, R.h);
            strokeRange(0, M, wide + 5, 'rgba(196,219,246,.30)');
            strokeRange(0, M, wide, '#1b3557');
            /* the logo idea: lane dashes on one side turn into data points on the other */
            strokeRange(q1 + span, 3 * q1 - span, 1.6, 'rgba(255,255,255,.55)', [9, 10]);
            strokeRange(-q1 + span, q1 - span, 3.4, 'rgba(249,115,22,.75)', [0.1, 11], 'round');
            var onBridge = function (k) { var f = k.x / ROAD; return Math.abs(f - 0.25) < 0.05; };
            model.cars.forEach(function (k) { if (!onBridge(k)) car(k); });
            strokeRange(q1 - span, q1 + span, wide + 12, 'rgba(3,12,26,.35)');
            strokeRange(q1 - span, q1 + span, wide + 5, '#8fa6c4');
            strokeRange(q1 - span, q1 + span, wide, '#213f66');
            model.cars.forEach(function (k) { if (onBridge(k)) car(k); });
        }
        function column() {
            var c = S.ctx, d = S.dpr;
            c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(strip, -d, 0); c.restore();
            model.cars.forEach(function (k, i) {
                var y = S.h - k.x / ROAD * S.h, p = prevY[i];
                if (p !== undefined && Math.abs(p - y) < S.h / 2) { c.strokeStyle = speedColour(k.v); c.lineWidth = 1.7; c.beginPath(); c.moveTo(S.w - 2, p); c.lineTo(S.w - 1, y); c.stroke(); }
                prevY[i] = y;
            });
        }
        function read(force) {
            var now = performance.now(); if (!force && now - lastRead < 250) return; lastRead = now;
            var s = model.stats(), txt = s.slow >= 2 ? 'Phantom jam: it moves backwards along the road' : s.min < 0.7 * s.mean ? 'A slowdown is spreading' : 'Traffic is flowing';
            q('[data-r=speed]').textContent = Math.round(s.mean * 3.6); q('[data-r=slow]').textContent = s.slow;
            var st = q('[data-r=state]'); if (st.textContent !== txt) st.textContent = txt; st.classList.toggle('is-jam', s.slow >= 2);
        }
        function tick() {
            model.step(STEP);
            if (!touched && model.time > 7) { touched = true; model.brake(0); }
            if (strip) { col += STEP; var per = 90 / S.w; if (col >= per) { col -= per; column(); } }
        }
        function frame(ts) {
            if (!playing || !visible) { last = 0; return; }
            if (last) {
                acc += Math.min(0.1, (ts - last) / 1000) * SPEEDUP;
                while (acc >= STEP) { tick(); acc -= STEP; }
                draw(); read();
            }
            last = ts; requestAnimationFrame(frame);
        }
        function run() { if (playing && visible && !last) { last = 0; requestAnimationFrame(frame); } }
        function setPlaying(on) { playing = on; var b = q('[data-b=pause]'); b.textContent = on ? 'Pause' : 'Play'; b.setAttribute('aria-pressed', String(!on)); last = 0; run(); }
        function brake(i) { touched = true; model.brake(i); if (!playing) setPlaying(true); }

        road.addEventListener('pointerdown', function (e) {
            var b = road.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = -1, d = 44;
            model.cars.forEach(function (c, i) { var p = at(path, c.x - CAR / 2), k = Math.hypot(p[0] - x, p[1] - y); if (k < d) { d = k; best = i; } });
            if (best >= 0) { brake(best); q('.flow-hint').classList.add('is-done'); }
        });
        q('[data-b=brake]').addEventListener('click', function () { brake(Math.floor(Math.random() * model.cars.length)); });
        q('[data-b=reset]').addEventListener('click', function () { touched = true; restart(); });
        q('[data-b=pause]').addEventListener('click', function () { setPlaying(!playing); });
        inN.addEventListener('input', function () { touched = true; restart(); });
        inS.addEventListener('input', function () { touched = true; model.setSmart(inS.value / 100); labels(); draw(); });

        size(); restart(); setPlaying(playing);
        new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; last = 0; run(); }, { threshold: 0.05 }).observe(road);
        var w0 = road.clientWidth;
        new ResizeObserver(function () { if (road.clientWidth && road.clientWidth !== w0) { w0 = road.clientWidth; size(); draw(); } }).observe(road);
        /* hooks for testing the page */
        host.flowModel = function () { return model; };
        host.flowAdvance = function (seconds) { for (var i = 0; i < seconds / STEP; i++) tick(); draw(); read(true); };
    }

    root.FlowRoad = { Model: Model, ROAD: ROAD, CAR: CAR };
    document.querySelectorAll('[data-flow]').forEach(function (h) { new Flow(h); });
})(typeof window !== 'undefined' ? window : this);
