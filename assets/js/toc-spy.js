// Marks the sidebar TOC entry of the section being read (layouts/single.html).
(function () {
  'use strict';

  var box = document.querySelector('[data-toc-spy]');
  if (!box) return;

  var items = Array.prototype.slice.call(box.querySelectorAll('a[href^="#"]'))
    .map(function (link) {
      var id = link.getAttribute('href').slice(1);
      try { id = decodeURIComponent(id); } catch (e) { /* keep raw */ }
      return { link: link, target: document.getElementById(id) };
    })
    .filter(function (item) { return item.target; });
  if (!items.length) return;

  var current = null;
  var raf = 0;

  function update() {
    raf = 0;
    // A section counts as "being read" once its heading passes this line.
    var line = Math.min(window.innerHeight * 0.3, 160);
    var active = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].target.getBoundingClientRect().top - line > 0) break;
      active = items[i];
    }
    // At the very bottom, the last section may be too short to reach the line.
    var doc = document.documentElement;
    var scrollable = doc.scrollHeight > window.innerHeight + 2;
    if (scrollable && window.innerHeight + window.pageYOffset >= doc.scrollHeight - 2) {
      active = items[items.length - 1];
    }
    if (active === current) return;
    if (current) {
      current.link.classList.remove('is-active');
      current.link.removeAttribute('aria-current');
    }
    current = active;
    if (current) {
      current.link.classList.add('is-active');
      current.link.setAttribute('aria-current', 'location');
    }
  }

  function schedule() {
    if (!raf) raf = window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
})();
