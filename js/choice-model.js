/* Travel choice model for the small city on both websites: a multinomial logit with road congestion.
   A teaching model. The values are illustrative and are not results from any study. */
(function (root) {
    'use strict';
    var KM = 8, MODES = ['car', 'bus', 'metro'], FACTORS = ['time', 'wait', 'cost', 'habit'];
    var TASTE = { time: -0.055, wait: -0.085, cost: -0.5 }, HABIT = { car: 0.95, bus: -0.15, metro: 0.25 };
    var TODAY = { headway: 12, fare: 100, drive: 100, lane: false, metro: true };

    /* minutes and cost of each choice when a share `s` of all people drive */
    function city(o, s) {
        var car = 15 * (1 + 1.15 * Math.pow(s / 0.6, 3));
        return {
            car: { time: car, wait: 3, cost: 3 * o.drive / 100 },
            bus: { time: o.lane ? 21 : 8 + car, wait: 5 + o.headway / 2, cost: o.fare / 100 },
            metro: { time: 14, wait: 13, cost: 1.6 * o.fare / 100 }
        };
    }
    function parts(c, m) { return { time: TASTE.time * c[m].time, wait: TASTE.wait * c[m].wait, cost: TASTE.cost * c[m].cost, habit: HABIT[m] }; }
    function open(o) { return MODES.filter(function (m) { return m !== 'metro' || o.metro; }); }
    function shares(o, c) {
        var sum = 0, out = { car: 0, bus: 0, metro: 0 };
        open(o).forEach(function (m) { var p = parts(c, m); out[m] = Math.exp(p.time + p.wait + p.cost + p.habit); sum += out[m]; });
        MODES.forEach(function (m) { out[m] /= sum; });
        return out;
    }
    /* the balance point: the traffic people expect is the traffic their choices make */
    function solve(o) {
        var lo = 0, hi = 1, s, c, x;
        for (var i = 0; i < 40; i++) { s = (lo + hi) / 2; if (shares(o, city(o, s)).car > s) lo = s; else hi = s; }
        c = city(o, s); x = shares(o, c);
        var avg = 0; MODES.forEach(function (m) { avg += x[m] * (c[m].time + c[m].wait); });
        return { share: x, city: c, speed: KM / c.car.time * 60, trip: avg };
    }
    /* how much each factor pulls people towards a choice, compared with the average of the open choices; the parts add up exactly */
    function why(o, r, mode) {
        var list = open(o), out = {};
        FACTORS.forEach(function (f) {
            var mean = list.reduce(function (t, m) { return t + parts(r.city, m)[f]; }, 0) / list.length;
            out[f] = parts(r.city, mode)[f] - mean;
        });
        return out;
    }
    var api = { MODES: MODES, FACTORS: FACTORS, TODAY: TODAY, solve: solve, why: why };
    if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ChoiceModel = api;
})(this);
