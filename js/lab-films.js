/* Lab films: choosing a film in the list plays it in the large player.
   Without this script the links still open each film. To add a film, add one <li> to the list. */
(function () {
    'use strict';
    document.querySelectorAll('[data-films]').forEach(function (box) {
        var video = box.querySelector('video'), play = box.querySelector('.films-play'), links = [].slice.call(box.querySelectorAll('.films-list a'));
        var title = box.querySelector('.films-now h3'), text = box.querySelector('.films-now-text'), paper = box.querySelector('.films-now a');
        function start() { play.hidden = true; video.controls = true; var p = video.play(); if (p) p.catch(function () { /* the visitor can still press play */ }); }
        function choose(link) {
            links.forEach(function (l) { if (l === link) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
            title.textContent = link.dataset.title; text.textContent = link.dataset.text;
            paper.hidden = !link.dataset.paper; if (link.dataset.paper) paper.href = link.dataset.paper;
            video.poster = link.querySelector('img').src; video.setAttribute('aria-label', link.dataset.title); video.src = link.href; start();
        }
        video.controls = false; play.hidden = false;
        play.addEventListener('click', function () { start(); video.focus(); });
        links.forEach(function (link) {
            link.addEventListener('click', function (e) {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault(); choose(link);
                var r = box.querySelector('.films-screen').getBoundingClientRect();
                if (r.top < 70 || r.bottom > innerHeight) box.querySelector('.films-screen').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            });
        });
    });
})();
