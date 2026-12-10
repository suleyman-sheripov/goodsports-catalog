export function initMobileHeader(header: HTMLElement, dialog: HTMLDialogElement, mobile: MediaQueryList) {
  const searchForm = header.querySelector<HTMLFormElement>('#site-search')!;
  const searchInput = searchForm.querySelector<HTMLInputElement>('input')!;
  const searchTrigger = header.querySelector<HTMLButtonElement>('#mobile-header-search')!;
  const bottomSearch = document.querySelector<HTMLButtonElement>('[data-mobile-search]')!;
  let searchOpener: HTMLButtonElement = searchTrigger;
  let previousY = Math.max(0, window.scrollY);

  function showHeader() {
    header.removeAttribute('data-scroll-hidden');
  }

  function setSearchOpen(open: boolean) {
    header.toggleAttribute('data-search-open', open);
    searchTrigger.setAttribute('aria-expanded', String(open));
  }

  function openSearch(opener: HTMLButtonElement) {
    showHeader();
    searchOpener = opener;
    if (!document.body.classList.contains('is-product')) setSearchOpen(true);
    searchInput.focus({ preventScroll: true });
  }

  searchTrigger.addEventListener('click', () => {
    if (header.hasAttribute('data-search-open')) setSearchOpen(false);
    else openSearch(searchTrigger);
  });
  bottomSearch.addEventListener('click', () => openSearch(bottomSearch));

  searchForm.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !header.hasAttribute('data-search-open')) return;
    event.preventDefault();
    setSearchOpen(false);
    searchOpener.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', event => {
    if (!header.hasAttribute('data-search-open') || !(event.target instanceof Node)) return;
    if (!header.contains(event.target) && !bottomSearch.contains(event.target)) setSearchOpen(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && !header.contains(event.relatedTarget)) setSearchOpen(false);
  });

  mobile.addEventListener('change', () => {
    showHeader();
    setSearchOpen(false);
    previousY = Math.max(0, window.scrollY);
  });
  window.addEventListener('scroll', () => {
    if (!mobile.matches) return;
    const currentY = Math.max(0, window.scrollY);
    if (currentY <= header.offsetHeight || dialog.open || searchForm.contains(document.activeElement)) {
      showHeader();
      previousY = currentY;
      return;
    }
    if (Math.abs(currentY - previousY) < 12) return;
    header.toggleAttribute('data-scroll-hidden', currentY > previousY);
    previousY = currentY;
  }, { passive: true });
}
