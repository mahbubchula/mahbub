/* ==========================================================================
   Shared motion for the personal and the lab site: a small car that shows how
   far down the page you are, cursor light on cards, and a circular reveal when
   the colour theme changes. All of it is off for visitors who prefer less motion.
   ========================================================================== */
(function () {
    'use strict';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var bar = document.createElement('div');
    bar.className = 'road-progress'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i><b></b>';
    document.body.appendChild(bar);
    var queued = false;
    function progress() {
        queued = false;
        var max = document.documentElement.scrollHeight - innerHeight;
        bar.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max) : 0);
    }
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(progress); } }, { passive: true });
    addEventListener('resize', progress); progress();

    if (window.matchMedia('(hover: hover)').matches) {
        var CARDS = '.card,.theme-card,.service-card,.pillar,.country,.course-card,.tool-card,.lab-stat';
        document.addEventListener('pointermove', function (e) {
            var c = e.target.closest && e.target.closest(CARDS); if (!c) return;
            var r = c.getBoundingClientRect();
            c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
            c.classList.add('has-light');
        }, { passive: true });
    }

    var toggle = document.getElementById('themeToggle'), passing = false;
    if (toggle && document.startViewTransition) {
        document.addEventListener('click', function (e) {
            if (passing || !toggle.contains(e.target)) return;
            e.stopPropagation(); e.preventDefault();
            var r = toggle.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            var root = document.documentElement; root.classList.add('theme-wipe');
            var vt = document.startViewTransition(function () { passing = true; toggle.click(); passing = false; });
            vt.ready.then(function () {
                var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
                root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] },
                    { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
            }).catch(function () {});
            vt.finished.finally(function () { root.classList.remove('theme-wipe'); });
        }, true);
    }
})();
