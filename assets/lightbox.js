/* Lightbox for case study images: click (or Enter/Space) an image to see it large.
   Arrow keys or the buttons move between images, Esc / the close button / a click outside closes. */
{
  const imgs = [...document.querySelectorAll('.case-main img')]
    .filter((img) => !img.closest('a, button, .breadcrumbs'));

  if (imgs.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Image viewer');
    dlg.innerHTML =
      '<figure class="lightbox-figure"><img alt=""><figcaption class="lightbox-count"></figcaption></figure>' +
      '<button class="lightbox-btn lightbox-close" type="button" aria-label="Close image">×</button>' +
      '<button class="lightbox-btn lightbox-prev" type="button" aria-label="Previous image">‹</button>' +
      '<button class="lightbox-btn lightbox-next" type="button" aria-label="Next image">›</button>';
    document.body.appendChild(dlg);

    const big = dlg.querySelector('img');

    // Sharp, not just big: an image is shown at most at its pixel width divided by the screen's
    // pixel density (max 2), so it is never stretched. Small images stay as large as on the page.
    let shownOnPage = 0;
    const fit = () => {
      if (!big.naturalWidth) return;
      const sharp = big.naturalWidth / Math.min(window.devicePixelRatio || 1, 2);
      big.style.maxWidth = `min(100%, ${Math.round(Math.max(sharp, shownOnPage))}px)`;
    };
    big.addEventListener('load', fit);
    const count = dlg.querySelector('.lightbox-count');
    const prev = dlg.querySelector('.lightbox-prev');
    const next = dlg.querySelector('.lightbox-next');
    let index = 0;
    let opener = null;

    const show = (i) => {
      index = (i + imgs.length) % imgs.length;
      const src = imgs[index];
      shownOnPage = src.getBoundingClientRect().width;
      big.src = src.currentSrc || src.src;
      if (big.complete) fit(); // same picture again: no new load event
      big.alt = src.alt || '';
      count.textContent = imgs.length > 1 ? `${index + 1} / ${imgs.length}` : '';
    };

    const open = (i) => {
      opener = imgs[i];
      show(i);
      dlg.showModal();
      document.documentElement.classList.add('lightbox-open');
    };

    const close = () => dlg.close();

    dlg.addEventListener('close', () => {
      document.documentElement.classList.remove('lightbox-open');
      if (opener) opener.focus();
    });

    if (imgs.length < 2) { prev.hidden = true; next.hidden = true; }

    imgs.forEach((img, i) => {
      img.classList.add('zoomable');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Open larger image' + (img.alt ? ': ' + img.alt : ''));
      img.addEventListener('click', () => open(i));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });

    dlg.querySelector('.lightbox-close').addEventListener('click', close);
    prev.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.classList.contains('lightbox-figure')) close();
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' && imgs.length > 1) show(index - 1);
      if (e.key === 'ArrowRight' && imgs.length > 1) show(index + 1);
    });
  }
}
