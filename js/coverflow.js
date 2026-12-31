/* A sliding row of journal covers on the home page. Each cover opens the papers in that journal. */
(async function () {
    'use strict';
    var section = document.getElementById('coverflow-section'); if (!section || !window.JournalCovers) return;
    var row = section.querySelector('.coverflow');
    try {
        var data = await (await fetch('data/publications.json')).json(), count = {};
        data.publications.forEach(function (p) { if (/journal/.test(p.category)) count[p.venue] = (count[p.venue] || 0) + 1; });
        var names = Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b); });
        if (!names.length) return;
        names.forEach(function (name) {
            var n = count[name], li = document.createElement('li'), a = document.createElement('a');
            a.href = 'pages/publications.html?journal=' + encodeURIComponent(name);
            a.setAttribute('aria-label', name + ', ' + n + (n === 1 ? ' paper' : ' papers'));
            a.innerHTML = JournalCovers.html(JournalCovers.find(name)) + '<span class="shelf-count">' + n + (n === 1 ? ' paper' : ' papers') + '</span>';
            li.appendChild(a); row.appendChild(li);
        });
        var accepted = data.publications.filter(function (p) { return p.category === 'accepted-journal'; }).length;
        var papers = names.reduce(function (sum, name) { return sum + count[name]; }, 0);
        section.querySelector('[data-journals]').textContent = names.length;
        section.querySelector('[data-papers]').textContent = papers;
        section.querySelector('[data-split]').textContent = accepted ? (papers - accepted) + ' published and ' + accepted + ' accepted' : papers + ' published';
        section.hidden = false;
        var step = function () { return row.children[1].offsetLeft - row.children[0].offsetLeft; };
        var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        row.scrollLeft = step() * Math.min(3, names.length - 1);
        section.querySelectorAll('[data-move]').forEach(function (b) {
            b.addEventListener('click', function () { row.scrollBy({ left: step() * 2 * b.dataset.move, behavior: calm ? 'auto' : 'smooth' }); });
        });
    } catch (e) { section.hidden = true; }
})();
