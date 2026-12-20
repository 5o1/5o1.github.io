// Multi-select category filter for section lists (layouts/list.html).
//
// The unfiltered list stays server-rendered and server-paginated. The card
// index (filter-index.json, built by layouts/list.filterindex.json) is fetched
// only once the visitor shows interest in the filter; after that, filtering
// (union of the selected categories) and paging run against the index.
//
// URLs: /<lang>/<section>/?category=a,b&page=2 for a filtered view; the
// normal /<lang>/<section>/page/N/ for the unfiltered one.
(function () {
  'use strict';

  var root = document.querySelector('[data-cf-root]');
  if (!root) return;

  var list = root.querySelector('[data-cf-list]');
  var panel = root.querySelector('[data-cf-panel]');
  var statusEl = root.querySelector('[data-cf-status]');
  var allOpt = root.querySelector('[data-cf-all]');
  var opts = Array.prototype.slice.call(root.querySelectorAll('[data-cf-key]'));
  if (!list || !panel || !allOpt || !opts.length) return;

  var cfg = root.dataset;
  var base = cfg.cfBase;
  var total = parseInt(cfg.cfTotal, 10) || 0;
  var pageSize = parseInt(cfg.cfPageSize, 10) || 5; // same as the server paginator
  var order = opts.map(function (o) { return o.getAttribute('data-cf-key'); });
  var docEl = document.documentElement;

  var index = null;     // parsed filter-index.json
  var loading = null;   // in-flight fetch promise
  var rendered = false; // list currently holds index-rendered cards
  var current = { keys: [], page: 1 };

  // ---- URL state ---------------------------------------------------------

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    var wanted = (params.get('category') || '').split(',');
    var keys = order.filter(function (k) { return wanted.indexOf(k) !== -1; });
    var page;
    if (keys.length) {
      page = parseInt(params.get('page'), 10) || 1;
    } else {
      var m = window.location.pathname.match(/\/page\/(\d+)\/?$/);
      page = m ? parseInt(m[1], 10) : 1;
    }
    return { keys: keys, page: Math.max(1, page), hadQuery: params.has('category') };
  }

  function urlFor(keys, page) {
    if (!keys.length) return page > 1 ? base + 'page/' + page + '/' : base;
    var url = base + '?category=' + keys.map(encodeURIComponent).join(',');
    return page > 1 ? url + '&page=' + page : url;
  }

  // ---- Index -------------------------------------------------------------

  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch(cfg.cfIndex, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          index = data;
          return data;
        }, function (err) {
          loading = null; // allow a retry on the next interaction
          throw err;
        });
    }
    return loading;
  }

  function matching(keys) {
    if (!keys.length) return index.entries;
    return index.entries.filter(function (e) {
      return e.c.some(function (k) { return keys.indexOf(k) !== -1; });
    });
  }

  // ---- Rendering ---------------------------------------------------------

  function pagerLink(cls, keys, page, label) {
    var a = document.createElement('a');
    a.className = cls;
    a.href = urlFor(keys, page);
    if (keys.length) a.setAttribute('data-cf-page', String(page));
    a.textContent = label;
    return a;
  }

  function render(state) {
    var entries = matching(state.keys);
    var pages = Math.max(1, Math.ceil(entries.length / pageSize));
    var page = Math.min(state.page, pages);
    if (page !== state.page) {
      state.page = page; // e.g. ?page=9 on a 2-page result
      window.history.replaceState({ cf: true }, '', urlFor(state.keys, page));
    }

    var html = entries.slice((page - 1) * pageSize, page * pageSize)
      .map(function (e) { return e.h; }).join('');
    list.innerHTML = html;

    if (!entries.length) {
      var empty = document.createElement('p');
      empty.className = 'cf-empty';
      empty.textContent = cfg.cfEmpty;
      list.appendChild(empty);
    }

    if (pages > 1) {
      var footer = document.createElement('footer');
      footer.className = 'page-footer';
      var nav = document.createElement('nav');
      nav.className = 'pagination';
      if (page > 1) nav.appendChild(pagerLink('prev', state.keys, page - 1, '\u00ab\u00a0' + cfg.cfPrev + '\u00a0'));
      if (page < pages) nav.appendChild(pagerLink('next', state.keys, page + 1, cfg.cfNext + '\u00a0\u00bb'));
      footer.appendChild(nav);
      list.appendChild(footer);
    }

    rendered = true;
    setStatus(state.keys, entries.length);

    // Replay the entrance animation.
    list.classList.remove('cf-enter');
    void list.offsetWidth;
    list.classList.add('cf-enter');
  }

  function setStatus(keys, count) {
    statusEl.textContent = keys.length
      ? cfg.cfStatusText.replace('{n}', count).replace('{total}', total)
      : '';
  }

  function syncControls(keys) {
    opts.forEach(function (o) {
      var on = keys.indexOf(o.getAttribute('data-cf-key')) !== -1;
      o.classList.toggle('is-active', on);
      o.setAttribute('aria-pressed', String(on));
    });
    allOpt.classList.toggle('is-active', !keys.length);
    allOpt.setAttribute('aria-pressed', String(!keys.length));
  }

  function setBusy(on) {
    list.classList.toggle('is-loading', on);
    if (on) list.setAttribute('aria-busy', 'true');
    else list.removeAttribute('aria-busy');
  }

  function revealList() {
    docEl.classList.remove('cf-pending');
  }

  // ---- State changes -----------------------------------------------------

  // history: 'push' | 'replace' | null (already at the right URL)
  function show(state, history, after) {
    current = state;
    syncControls(state.keys);
    if (history) {
      window.history[history === 'push' ? 'pushState' : 'replaceState'](
        { cf: true }, '', urlFor(state.keys, state.page));
    }

    // Unfiltered and the server page is still in place: nothing to render.
    if (!state.keys.length && !rendered) {
      setStatus(state.keys, total);
      revealList();
      return;
    }

    var slow = window.setTimeout(function () { setBusy(true); }, 120);
    function done() {
      window.clearTimeout(slow);
      if (current !== state) return; // a newer request owns the busy state
      setBusy(false);
      revealList();
    }

    loadIndex().then(function () {
      if (current !== state) return; // superseded by a newer click
      render(state);
      if (after) after();
    }, function () {
      if (current !== state) return;
      // Index unavailable: fall back to the plain links. A single category
      // still has its taxonomy page; anything else resets to the server list.
      var only = state.keys.length === 1 && opts.filter(function (o) {
        return o.getAttribute('data-cf-key') === state.keys[0];
      })[0];
      if (only) {
        window.location.href = only.getAttribute('href');
      } else {
        syncControls([]);
        setStatus([], total);
        window.history.replaceState({ cf: true }, '', urlFor([], 1));
      }
    }).then(done, function (err) {
      done();
      throw err;
    });
  }

  function keepListInView() {
    var top = list.getBoundingClientRect().top;
    if (top < 0) {
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: window.pageYOffset + top - 24, behavior: calm ? 'auto' : 'smooth' });
    }
  }

  function toggle(opt) {
    var keys;
    if (opt === allOpt) {
      if (!current.keys.length) return;
      keys = [];
    } else {
      var key = opt.getAttribute('data-cf-key');
      var on = current.keys.indexOf(key) === -1;
      keys = order.filter(function (k) {
        return k === key ? on : current.keys.indexOf(k) !== -1;
      });
    }
    // Filter toggles replace the history entry; only paging pushes one.
    show({ keys: keys, page: 1 }, 'replace', keepListInView);
  }

  function isPlainClick(ev) {
    return ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey;
  }

  // ---- Wiring ------------------------------------------------------------

  [allOpt].concat(opts).forEach(function (o) {
    o.setAttribute('role', 'button');
    o.setAttribute('aria-pressed', 'false');
  });

  root.addEventListener('click', function (ev) {
    var opt = ev.target.closest('[data-cf-key], [data-cf-all]');
    if (opt && panel.contains(opt)) {
      if (!isPlainClick(ev)) return; // let modified clicks open the link
      ev.preventDefault();
      toggle(opt);
      return;
    }
    var pageLink = ev.target.closest('[data-cf-page]');
    if (pageLink && list.contains(pageLink) && isPlainClick(ev)) {
      ev.preventDefault();
      var page = parseInt(pageLink.getAttribute('data-cf-page'), 10) || 1;
      show({ keys: current.keys, page: page }, 'push', function () {
        window.scrollTo(0, 0);
        list.focus({ preventScroll: true });
      });
    }
  });

  // role="button" on a link: make Space activate it like a real button.
  panel.addEventListener('keydown', function (ev) {
    if (ev.key !== ' ') return;
    var opt = ev.target.closest('[data-cf-key], [data-cf-all]');
    if (!opt) return;
    ev.preventDefault();
    toggle(opt);
  });

  // Start fetching as soon as the visitor reaches for the filter.
  ['pointerenter', 'focusin', 'touchstart'].forEach(function (type) {
    panel.addEventListener(type, function () { loadIndex().catch(function () {}); },
      { once: true, passive: true });
  });

  window.addEventListener('popstate', function () {
    var state = readUrl();
    if (!state.keys.length && !rendered) return;
    show({ keys: state.keys, page: state.page }, null);
  });

  // Restore a shared ?category= link.
  var initial = readUrl();
  if (initial.keys.length) {
    show({ keys: initial.keys, page: initial.page }, 'replace');
  } else {
    if (initial.hadQuery) {
      // Unknown categories only: drop the query, keep the server page.
      window.history.replaceState(window.history.state, '', urlFor([], initial.page));
    }
    syncControls([]);
    revealList();
  }
})();
