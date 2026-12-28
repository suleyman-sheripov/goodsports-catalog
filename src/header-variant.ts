const preferenceKey = 'goodsports-catalog:desktop-header';

export function initHeaderVariant(header: HTMLElement, mobile: MediaQueryList, preview: boolean, closeBrowse: () => void) {
  const logo = header.querySelector<HTMLImageElement>('.brand-home img')!;
  const search = header.querySelector<HTMLInputElement>('#site-query')!;
  const originalLogo = logo.dataset.lightLogo || logo.getAttribute('src')!;
  const placeholder = search.placeholder;
  const compact = matchMedia('(max-width:991px)');
  let dark = true;

  function apply() {
    // Keep the existing phone layouts independent of the desktop preference.
    const darkHeader = mobile.matches ? preview : dark;
    const compactLogo = darkHeader && compact.matches;
    const src = darkHeader ? (compactLogo ? 'media/mobileLogo.svg' : 'media/logo.svg') : originalLogo;
    if (document.body.classList.contains('gs-dark-header') !== darkHeader) closeBrowse();
    document.body.classList.toggle('gs-dark-header', darkHeader);
    if (logo.getAttribute('src') !== src) logo.setAttribute('src', src);
    search.placeholder = compactLogo ? 'Поиск' : placeholder;
  }

  function restore() {
    try {
      dark = localStorage.getItem(preferenceKey) !== 'light';
    } catch { /* Storage can be disabled. Keep the current selection. */ }
    apply();
  }

  restore();
  mobile.addEventListener('change', apply);
  compact.addEventListener('change', apply);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => {
    if (event.key === preferenceKey || event.key === null) restore();
  });
  document.addEventListener('keydown', event => {
    if (mobile.matches || event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code !== 'KeyH' && !/^[hHрР]$/.test(event.key)) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable ||
        event.target.closest('input, textarea, select, [role="textbox"], [role="searchbox"], [role="combobox"]'))) return;
    event.preventDefault();
    dark = !dark;
    apply();
    try {
      localStorage.setItem(preferenceKey, dark ? 'dark' : 'light');
    } catch { /* The shortcut still works for the current page. */ }
  });
}
