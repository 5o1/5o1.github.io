// Figures that link to their full-size image open it in an overlay on the
// current page. Without JavaScript, or with a modifier key held, the link
// still navigates to the image file.
(function () {
  var IMAGE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
  var zh = (document.documentElement.lang || '').toLowerCase().indexOf('zh') === 0;
  var dialog, image, caption, opener;

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'lightbox-close';
    close.setAttribute('aria-label', zh ? '关闭' : 'Close');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    image = document.createElement('img');
    image.className = 'lightbox-image';
    caption = document.createElement('p');
    caption.className = 'lightbox-caption';
    dialog.append(close, image, caption);
    // Any click inside the overlay closes it; the image is shown whole, so
    // there is nothing in it to interact with.
    dialog.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () {
      document.documentElement.classList.remove('lightbox-open');
      image.removeAttribute('src');
      if (opener) opener.focus({ preventScroll: true });
    });
    document.body.append(dialog);
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest && event.target.closest('.post-content figure a[href]');
    if (!link || !link.querySelector('img')) return;
    var href = link.getAttribute('href').split(/[?#]/)[0];
    if (!IMAGE.test(href)) return;
    event.preventDefault();
    if (!dialog) build();
    var figure = link.closest('figure');
    var text = figure && figure.querySelector('figcaption');
    opener = link;
    image.src = link.href;
    image.alt = link.querySelector('img').alt || '';
    caption.textContent = text ? text.textContent.trim() : '';
    caption.hidden = !caption.textContent;
    dialog.setAttribute('aria-label', image.alt || (zh ? '图片' : 'Image'));
    document.documentElement.classList.add('lightbox-open');
    dialog.showModal();
  });
})();
