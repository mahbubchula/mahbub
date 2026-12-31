/* "Copy citation" buttons, shared by both sites. The text sits in data-cite. */
(function () {
    'use strict';
    document.addEventListener('click', async function (e) {
        var b = e.target.closest && e.target.closest('.cite-btn'); if (!b) return;
        var ok = false;
        try { await navigator.clipboard.writeText(b.dataset.cite); ok = true; } catch (err) {
            var t = document.createElement('textarea'); t.value = b.dataset.cite; t.style.position = 'fixed'; t.style.opacity = '0';
            document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* shown below */ } t.remove(); b.focus();
        }
        b.dataset.label = b.dataset.label || b.textContent;
        b.textContent = ok ? 'Copied' : 'Could not copy'; b.classList.toggle('is-done', ok);
        clearTimeout(b.timer); b.timer = setTimeout(function () { b.textContent = b.dataset.label; b.classList.remove('is-done'); }, 2200);
    });
})();
