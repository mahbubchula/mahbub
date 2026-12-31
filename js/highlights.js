/* Fills the "Newest paper" card at the top of the home page from data/publications.json. */
(function () {
    'use strict';
    var card = document.querySelector('[data-newest]'); if (!card || !window.JournalCovers) return;
    fetch('data/publications.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
        var p = d.publications.filter(function (x) { return x.category === 'published-journal' && x.doi; }).sort(function (a, b) { return b.year - a.year; })[0]; if (!p) return;
        card.href = 'https://doi.org/' + p.doi; card.target = '_blank'; card.rel = 'noopener';
        card.querySelector('h3').textContent = p.title; card.querySelector('.hl-text p').textContent = p.venue + ', ' + p.year; card.querySelector('.hl-go').textContent = 'Read the paper';
        card.querySelector('.hl-cover').innerHTML = JournalCovers.html(JournalCovers.find(p.venue));
    }).catch(function () { /* the card then links to the full list */ });
})();
