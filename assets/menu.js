/* Hamburger menu for tablet and mobile.
   The button opens and closes the nav; Esc, a click outside or choosing a link closes it. */
{
  const header = document.querySelector('.site-header');
  const btn = header && header.querySelector('.menu-toggle');
  const nav = header && header.querySelector('nav');

  if (btn && nav) {
    const setOpen = (open, returnFocus) => {
      header.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (!open && returnFocus) btn.focus();
    };

    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      setOpen(open, false);
      if (open) {
        const first = nav.querySelector('a');
        if (first) first.focus();
      }
    });

    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false, false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, true);
    });

    document.addEventListener('click', (e) => {
      if (header.classList.contains('is-open') && !header.contains(e.target)) setOpen(false, false);
    });

    // back to desktop width: reset
    const wide = window.matchMedia('(min-width: 901px)');
    const reset = () => { if (wide.matches) setOpen(false, false); };
    if (wide.addEventListener) wide.addEventListener('change', reset);
  }
}
