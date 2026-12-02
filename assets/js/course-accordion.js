/* Course sections: keep the syllabus and lecture materials mutually exclusive,
 * and open the appropriate panel for on-page links and incoming deep links.
 */
(function () {
  'use strict';

  function openHashTarget() {
    if (!window.location.hash) return;

    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch (_) {
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;

    const panel = target.closest('details.course-section');
    if (!panel) return;
    panel.open = true;

    // A deep link inside a previously closed panel may need a second scroll
    // after the panel opens, so the requested heading is actually visible.
    if (target !== panel) {
      requestAnimationFrame(function () {
        target.scrollIntoView({ block: 'start' });
      });
    }
  }

  document.querySelectorAll('.course-unit-nav a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      const panel = target && target.closest('details.course-section');
      if (panel) panel.open = true;
    });
  });

  window.addEventListener('hashchange', openHashTarget);
  openHashTarget();
}());
