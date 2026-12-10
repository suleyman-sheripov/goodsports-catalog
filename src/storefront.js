import { mountHomeBanner, mountPromoBanners, mountProductCards, mountProductPage, unmountProductCards } from './views';
import { initMobileHeader } from './mobile-header';

export function startStorefront() {

  const store = window.GS_STORE;
  const tabs = window.GS_CATALOG;
  const main = document.querySelector('#main');
  if (!store || !tabs || !window.GS_BROWSE) {
    main.innerHTML = '<div class="shell empty-state" role="alert"><strong>Витрина не загрузилась</strong><p>Обновите страницу или откройте магазин.</p><a class="store-link" href="https://goodsports.by/">Открыть GOODSPORTS.BY</a></div>';
    return;
  }
  const { sports, collections } = window.GS_BROWSE;
  const header = document.querySelector('#header');
  const dialog = document.querySelector('#catalog-dialog');
  const catalogContent = document.querySelector('#catalog-content');
  const catalogTrigger = document.querySelector('#catalog-trigger');
  const mobileCatalogTrigger = document.querySelector('[data-mobile-catalog]');
  const mobile = window.matchMedia('(max-width: 760px)');
  const query = new URLSearchParams(location.search);
  const localPrefix = 'gs-catalog-favorites';
  const base = 'https://goodsports.by';
  const catalogById = new Map(tabs.map(tab => [tab.id, tab]));
  const browseSections = new Map([...tabs, ...collections].map(tab => [tab.id, tab]));
  const groupById = new Map([...browseSections.values()].flatMap(tab =>
    tab.groups.map(group => [group.id, { group, tab }])));
  for (const sport of sports) groupById.set(sport.id, { group: sport, tab: catalogById.get('sports') });
  const audiences = { adults: 'Взрослым', women: 'Женщинам', men: 'Мужчинам', kids: 'Детям' };
  const labels = {
    'miach-dlia-futbola': 'Футбольные мячи', 'miach-dlia-futzala': 'Футзальные мячи',
    'miach-dlia-basketbola': 'Баскетбольные мячи', 'miach-dlia-voleibola': 'Волейбольные мячи',
    'miach-dlia-gandbola': 'Гандбольные мячи', 'miach-boevoi': 'Боевые мячи',
    'miachi-detskie': 'Детские мячи', 'setka-dlia-miachei': 'Сетки и сумки для мячей',
    'vratarskaia-forma': 'Вратарская форма', 'sudeiskaia-forma': 'Судейская форма',
    'shchitki': 'Футбольные щитки', 'miach-dlia-metaniia': 'Мячи для метания',
    'velosipednaia-ekipirovka': 'Велосипедная экипировка', 'legkoatleticheskie-shipovki': 'Легкоатлетические шиповки',
    'dlia-pilatesa': 'Мячи для пилатеса', 'meshok-riukzak': 'Мешки для обуви',
    'poviazka-na-golovu': 'Повязки на голову', 'rukava': 'Спортивные рукава',
    'aksessuary-dlia-tennisa-badmintona': 'Аксессуары для тенниса и бадминтона',
    'legginsy-losiny': 'Легинсы и лосины', 'shlepantsy': 'Шлёпанцы',
    'kompressionnoe-bele': 'Компрессионное бельё', 'termobele': 'Термобельё',
    'nizhnee-bele': 'Нижнее бельё', 'koordinatsionnye-lestnitsy': 'Координационные лестницы',
  };
  const searchAliases = {
    'shipovki': 'сороконожки turf tf', 'futzalki': 'для зала мини-футбол indoor in',
    'category/ekipirovka': 'комплекты формы игровая форма экипировка',
    'futbolnaia-forma/detskaya': 'детям детская футбольная форма', 'khudi': 'толстовка кофта',
    'legginsy-losiny': 'леггинсы лосины тайтсы', 'kliushki': 'клюшка хоккей',
  };
  const iconStrokes = {
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    pay:'M2 5h20v14H2zm0 5h20m-16 5h4',
    menu:'M3 6h18M3 12h18M3 18h18', close:'m6 6 12 12M18 6 6 18',
    search:'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 5 5',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
    heart:'M20.8 8.6c0 3.9-8.8 9.4-8.8 9.4S3.2 12.5 3.2 8.6a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z',
    cart:'M2 4h3l2.2 11h11.3l2-7H6m3 12h.01m8 0h.01',
    home:'m3 10 9-7 9 7v11h-7v-7h-4v7H3Z',
    truck:'M3 5h12v12H3zm12 5h4l3 4v3h-7M7 17a2 2 0 1 0 4 0m5 0a2 2 0 1 0 4 0',
    store:'M3 9 5 4h14l2 5v2a2 2 0 0 1-4 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2 2 0 0 1-4 0Zm2 4v7h14v-7M10 20v-5h4v5',
    phone:'M7 3H4l-1 2c0 8.4 7.6 16 16 16l2-1v-3l-5-2-2 2c-3-1-6-4-7-7l2-2-2-5Z',
    percent:'M6 18 18 6M8 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm8 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
    users:'M14 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 2 4v2',
    kids:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1M11 4l2-2',
    trophy:'M8 4h8v6a4 4 0 0 1-8 0Zm0 1H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 1h8',
    shirt:'M8 4a4 4 0 0 0 8 0l5 3-2 5-3-1v9H8v-9l-3 1-2-5 5-3Z',
    shoe:'M3 11 8 9l2 3 4 1 2 2 4 1c1 .3 2 1 2 2v2H3v-9Zm0 6h5m5-4-1 2m4 0-1 2',
    bag:'M6 8h12l2 12H4L6 8Zm3 1V6a3 3 0 0 1 6 0v3',
    cones:'M5 19 10 5h4l5 14M3 19h18v2H3Zm5-8h8m-9 4h10',
    ball:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9 10l3-2 3 2-1 4h-4Zm3-2V3m-3 7-5-2m11 2 5-2m-6 6 3 5m-7-5-3 5',
    dumbbell:'M2 10v4m4-8v12m4-9v6m4-6v6m4-9v12m4-8v4M10 12h4M2 12h4m12 0h4',
    mountain:'m2 20 7-12 4 7 3-5 6 10ZM7 12l2 2 2-2',
    activity:'M2 12h5l3-7 4 14 3-7h5',
    arrow:'M4 12h15m-6-6 6 6-6 6',
    'chevron-right':'m9 5 7 7-7 7', 'chevron-left':'m15 5-7 7 7 7', 'chevron-down':'m6 9 6 6 6-6',
  };

  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (iconStrokes[name] || '') + '"></path></svg>';
  }

  function iconsIn(container) {
    container.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
  }

  function safe(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  }

  function route(values) {
    const params = new URLSearchParams(Object.entries(values).filter(([, value]) => value));
    return '?' + params.toString();
  }

  function categoryName(key) {
    return labels[key] || store.categories[key]?.label || '';
  }

  function cleanAudience(value) {
    return Object.hasOwn(audiences, value) ? value : '';
  }

  function categoryRoute(key, audience, tab) {
    return route({ category: key, audience, from: tab });
  }

  function sectionRoute(section, audience) {
    return route({ section, audience });
  }

  function groupRoute(group, audience) {
    return route({ group, audience });
  }

  const favorites = new Set(loadFavorites());
  function loadFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(localPrefix));
      return Array.isArray(value) ? value.filter(sku => Object.hasOwn(store.products, sku)) : [];
    } catch { return []; }
  }

  function originalOrCategory(url) {
    const original = new URL(url, base);
    const key = original.pathname.replace(/^\//, '');
    return original.origin === base && Object.hasOwn(store.categories, key) ? categoryRoute(key) : url;
  }

  let selectedTab = catalogById.get(query.get('from') || query.get('section')) || catalogById.get(groupById.get(query.get('group'))?.tab.id) || tabs[0];
  let selectedAudience = cleanAudience(query.get('audience')) || selectedTab.audience || '';
  const tabButtons = document.querySelector('#catalog-tabs');
  tabButtons.innerHTML = tabs.map(tab => '<button class="catalog-tab" type="button" data-tab="' + tab.id +
    '" aria-controls="catalog-content" aria-pressed="false">' + icon(tab.icon) + '<img class="catalog-art" src="media/guide/' + tab.id + '.webp" alt="" loading="lazy"><span>' + safe(tab.name) +
    '</span></button>').join('');

  function showCatalog(tab = selectedTab) {
    if (tab !== selectedTab) selectedAudience = tab.audience || '';
    selectedTab = tab;
    const audience = selectedAudience;
    document.querySelector('#catalog-title').textContent = tab.name;
    document.querySelector('#catalog-audience').innerHTML = tab.id === 'adults'
      ? ['adults','women','men'].map(context => '<button type="button" data-audience="' + context +
        '" aria-pressed="' + (audience === context) + '">' + (context === 'adults' ? 'Все' : audiences[context]) + '</button>').join('') : '';
    tabButtons.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tab === tab.id)));

    const feature = menuFeature(tab.id, audience);
    let groups;
    if (mobile.matches) {
      groups = tab.groups.map(group => groupHTML(group, audience, tab.id, true)).join('') + feature;
    } else {
      // Balance the desktop columns without splitting a merchandise group.
      const columns = [[], [], []];
      const weight = [0, 0, 0];
      tab.groups.forEach((group, index) => {
        const column = index < 3 ? index : weight.indexOf(Math.min(...weight));
        columns[column].push(groupHTML(group, audience, tab.id, true));
        weight[column] += Math.min(group.items.length, 7) + 2;
      });
      if (feature) columns[weight.indexOf(Math.min(...weight))].push(feature);
      groups = columns.map(column => '<div class="catalog-column">' + column.join('') + '</div>').join('');
    }
    catalogContent.innerHTML = '<div class="catalog-columns">' + groups +
      '</div><div class="end-link"><a class="store-link" href="' + safe(sectionRoute(tab.id, audience)) +
      '">Весь раздел</a></div>';
    catalogContent.scrollTop = 0;
  }

  function groupHTML(group, audience, tab, compact = false) {
    const path = groupRoute(group.id, audience);
    const cap = compact ? 7 : group.items.length;
    const links = group.items.slice(0, cap).map(key =>
      '<a class="catalog-link" href="' + safe(categoryRoute(key, audience, tab)) + '">' + safe(categoryName(key)) + '</a>').join('');
    return '<section class="catalog-group' + (compact ? '' : ' list-group') + '"><div class="group-heading"><h3>' +
      safe(group.title) + '</h3><a class="group-all" href="' + safe(path) + '" aria-label="Смотреть все: ' +
      safe(group.title) + '">Смотреть все</a></div>' + links + '</section>';
  }

  function menuFeature(tab, audience) {
    const refs = {
      adults: 'futbolnaia-forma', kids: 'futbolnaia-forma/detskaya', shoes: 'futzalki',
      clothing: 'sportivnye-kostiumy', sports: 'basketbolnaia-forma', balls: 'miach-dlia-futbola',
    };
    const key = refs[tab];
    const tile = store.blocks.flatMap(block => block.tiles).find(item => key && item.url === base + '/' + key);
    if (!tile) return '';
    return '<a class="menu-feature" href="' + safe(categoryRoute(key, audience, tab)) + '"><img src="' +
      safe(tile.image) + '" alt="" width="270" height="135"><span>' + safe(tile.label) + '</span></a>';
  }

  function openCatalog() {
    if (dialog.open) return;
    closeBrowse();
    if (!mobile.matches && header.getBoundingClientRect().bottom < header.offsetHeight / 2) window.scrollTo(0, 0);
    catalogTrigger.querySelector('[data-icon]').innerHTML = icon('close');
    catalogTrigger.setAttribute('aria-expanded', 'true');
    mobileCatalogTrigger.setAttribute('aria-expanded', 'true');
    dialog.style.setProperty('--dialog-top', Math.max(header.getBoundingClientRect().bottom, 0) + 'px');
    dialog.dataset.stage = 'sections';
    showCatalog();
    dialog.showModal();
    tabButtons.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  mobile.addEventListener('change', () => {
    closeBrowse();
    if (dialog.open) {
      dialog.dataset.stage = 'sections';
      showCatalog();
      tabButtons.querySelector('[aria-pressed="true"]')?.focus();
    }
  });

  const shopMenu = document.querySelector('#shop-menu');
  const shopTrigger = document.querySelector('#shop-trigger');
  shopTrigger.addEventListener('click', () => {
    shopMenu.showModal();
    shopTrigger.setAttribute('aria-expanded', 'true');
  });
  shopMenu.addEventListener('click', event => { if (event.target === shopMenu && event.clientX >= shopMenu.getBoundingClientRect().right) shopMenu.close(); });
  shopMenu.addEventListener('close', () => shopTrigger.setAttribute('aria-expanded', 'false'));
  mobile.addEventListener('change', () => { if (!mobile.matches && shopMenu.open) shopMenu.close(); });

  catalogTrigger.addEventListener('click', openCatalog);
  dialog.addEventListener('close', () => {
    catalogTrigger.setAttribute('aria-expanded', 'false');
    mobileCatalogTrigger.setAttribute('aria-expanded', 'false');
    catalogTrigger.querySelector('[data-icon]').innerHTML = icon('menu');
  });
  document.querySelector('#catalog-back').addEventListener('click', () => {
    dialog.dataset.stage = 'sections';
    tabButtons.querySelector('[aria-pressed="true"]')?.focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      dialog.close();
      return;
    }
    const tabButton = event.target.closest('[data-tab]');
    const filter = event.target.closest('[data-audience]');
    if (tabButton) {
      showCatalog(catalogById.get(tabButton.dataset.tab));
      if (mobile.matches) {
        dialog.dataset.stage = 'items';
        document.querySelector('#catalog-title').focus({ preventScroll: true });
      }
    }
    if (filter) {
      selectedAudience = filter.dataset.audience;
      showCatalog();
      document.querySelector('[data-audience="' + selectedAudience + '"]').focus();
    }
    if (event.target.closest('[data-close-menu]')) dialog.close();
  });
  let hoverDelay;
  tabButtons.addEventListener('pointerover', event => {
    const button = event.target.closest('[data-tab]');
    if (mobile.matches || event.pointerType !== 'mouse' || !button || button.contains(event.relatedTarget)) return;
    clearTimeout(hoverDelay);
    hoverDelay = setTimeout(() => {
      if (dialog.open) showCatalog(catalogById.get(button.dataset.tab));
    }, 140);
  });
  tabButtons.addEventListener('pointerleave', () => clearTimeout(hoverDelay));
  tabButtons.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const index = tabs.findIndex(tab => tab.id === event.target.dataset.tab);
    if (index < 0) return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length;
    tabButtons.children[next].focus();
    if (!mobile.matches) showCatalog(tabs[next]);
  });

  const browseNav = document.querySelector('#browse-nav');
  const browseItems = document.querySelector('#browse-items');
  const browsePanel = document.querySelector('#browse-panel');
  const browseScrim = document.querySelector('#browse-scrim');
  const primaryBrands = ['KELME', 'FN', 'Puma', 'Asics', 'Adidas', 'JOGEL'];
  const equipmentBrands = ['Torres', 'Mikasa', 'Head', 'Indigo', 'STARFIT', 'SPEEDO'];
  const mainLinks = [
    { id: 'women', name: audiences.women, section: 'adults', audience: 'women' },
    { id: 'men', name: audiences.men, section: 'adults', audience: 'men' },
    { id: 'kids', name: audiences.kids, section: 'kids', audience: 'kids' },
    { id: 'sports', name: 'Виды спорта', section: 'sports' },
    { id: 'brands', name: 'Бренды', section: 'brands' },
    ...collections.map(({ id, name }) => ({ id, name, section: id })),
  ];
  const featuredLinks = {
    women: ['vetrovki', store.products['FN4191001-000-WOM'].image, 'Женские ветровки'],
    men: ['futbolnaia-forma', 'media/1fd9fa83cb35b7.webp', 'Футбольная форма'],
    kids: ['futbolnaia-forma/detskaya', 'media/bc942e2bbb49e0.webp', 'Детская футбольная форма'],
    premium: ['pukhoviki', store.products['8261MF1014-000'].image, 'Зимняя одежда'],
    style: ['sumki', 'media/browse-style.webp', 'Сумки на каждый день'],
  };
  const shortlist = {
    women: {
      1: ['futbolki', 'legginsy-losiny', 'sportivnye-kostiumy', 'shorty', 'bra'],
      3: ['krossovki', 'krossovki/dlya-bega', 'futzalki', 'botinki', 'sandalii'],
    },
    men: {
      1: ['sportivnye-kostiumy', 'futbolki', 'shorty', 'briuki', 'termobele'],
      3: ['krossovki', 'futzalki', 'butsy', 'shipovki', 'krossovki/dlya-bega'],
    },
    kids: {
      1: ['sportivnye-kostiumy', 'futbolki', 'shorty', 'termobele', 'khudi'],
      3: ['krossovki', 'futzalki', 'shipovki', 'butsy', 'basketbolnye-krossovki'],
    },
  };
  let activeBrowse = null;
  let hoverTimer;
  let closeTimer;

  function browseHref(item) {
    return sectionRoute(item.section, item.audience);
  }

  function browseLink(label, href) {
    return '<a href="' + safe(href) + '">' + safe(label) + '</a>';
  }

  function browseColumn(title, links, href, more = 'Показать все') {
    return '<div class="browse-column"><h3>' + safe(title) + '</h3><div class="browse-links">' + links.join('') +
      '</div><a class="browse-more" href="' + safe(href) + '" aria-label="' + safe(more + ' — ' + title) + '">' + safe(more) + '</a></div>';
  }

  function browseContent(item) {
    if (item.id === 'sports') {
      const sportItems = (indices) => indices.map(index => {
        const sport = sports[index];
        return browseLink(sport.title, groupRoute(sport.id));
      });
      return [
        browseColumn('Командные виды', sportItems([0,3,4,10,8]), browseHref(item)),
        browseColumn('Индивидуальные виды', sportItems([1,5,6,7,11]), browseHref(item)),
        browseColumn('Фитнес и активный отдых', sportItems([2,9,12]), browseHref(item)),
      ].join('');
    }
    if (item.id === 'brands') {
      const brandItems = (names) => names.map(name => browseLink(name, route({ brand: name })));
      return [
        browseColumn('Одежда и обувь', brandItems(primaryBrands), browseHref(item), 'Показать все бренды'),
        browseColumn('Спортивный инвентарь', brandItems(equipmentBrands), browseHref(item), 'Показать все бренды'),
      ].join('');
    }
    const tab = browseSections.get(item.section);
    const order = item.audience ? [1,3,2,0,4] : [0,1,2];
    return order.map(index => {
      const group = tab.groups[index];
      const keys = shortlist[item.id]?.[index] || group.items.slice(0, 5);
      const links = keys.map(key => browseLink(categoryName(key), categoryRoute(key, item.audience, tab.id)));
      return browseColumn(group.title, links, groupRoute(group.id, item.audience));
    }).join('');
  }

  function featuredBrowse(item) {
    const feature = featuredLinks[item.id];
    if (!feature) return '';
    const [key, image, caption] = feature;
    return '<a class="browse-feature" href="' + safe(categoryRoute(key, item.audience, item.section)) + '"><img src="' +
      safe(image) + '" alt="" width="270" height="130"><span>' + safe(caption) + '</span></a>';
  }

  function syncBrowse() {
    browseItems.querySelectorAll('[data-browse]').forEach(li => {
      const expanded = li.dataset.browse === activeBrowse?.id;
      li.classList.toggle('is-open', expanded);
      li.querySelector('button').setAttribute('aria-expanded', String(expanded));
    });
  }

  function openBrowse(item) {
    clearTimeout(closeTimer);
    clearTimeout(hoverTimer);
    if (!item || dialog.open || item === activeBrowse) return;
    activeBrowse = item;
    browsePanel.innerHTML = '<div class="browse-panel-inner"><div class="browse-heading"><h2>' + safe(item.name) +
      '</h2><button type="button" class="icon-button" data-browse-close aria-label="Закрыть раздел">' + icon('close') +
      '</button></div><div class="browse-columns">' + browseContent(item) + featuredBrowse(item) +
      '</div><div class="browse-footer"><a class="store-link" href="' + safe(browseHref(item)) +
      '">Показать все</a></div></div>';
    browsePanel.style.setProperty('--browse-bottom', Math.max(browseNav.getBoundingClientRect().bottom, 0) + 'px');
    browsePanel.hidden = false;
    syncBrowse();
  }

  function closeBrowse(restoreFocus = false) {
    clearTimeout(closeTimer);
    clearTimeout(hoverTimer);
    if (!activeBrowse) return;
    const trigger = browseItems.querySelector('[data-browse="' + activeBrowse.id + '"] button');
    activeBrowse = null;
    browsePanel.hidden = true;
    syncBrowse();
    if (restoreFocus) trigger?.focus();
  }

  function initBrowse() {
    const currentSection = query.get('section') || query.get('from') || groupById.get(query.get('group'))?.tab.id ||
      (query.has('brand') ? 'brands' : '');
    const currentAudience = cleanAudience(query.get('audience'));
    browseItems.innerHTML = mainLinks.map(item => '<li class="browse-item" data-browse="' + item.id +
      '"><button type="button" aria-expanded="false" aria-controls="browse-panel"' + (currentSection === item.section &&
      (!item.audience || item.audience === (currentAudience || 'kids')) ? ' aria-current="true"' : '') + '>' +
      safe(item.name) + '</button></li>').join('');
    const getItem = element => mainLinks.find(item => item.id === element.closest('[data-browse]')?.dataset.browse);

    browseItems.addEventListener('pointerover', event => {
      const li = event.target.closest('[data-browse]');
      if (event.pointerType !== 'mouse' || !li || li.contains(event.relatedTarget)) return;
      clearTimeout(closeTimer);
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => openBrowse(getItem(li)), 90);
    });
    browseItems.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    browseNav.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    browseNav.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && !browsePanel.contains(document.activeElement)) {
        closeTimer = setTimeout(closeBrowse, 170);
      }
    });
    browseNav.addEventListener('click', event => {
      if (event.target.closest('[data-browse-close]')) {
        closeBrowse(true);
        return;
      }
      const item = getItem(event.target);
      if (!item) return;
      openBrowse(item);
      if (event.detail === 0) browsePanel.querySelector('.browse-links a')?.focus();
    });
    browseNav.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' && getItem(event.target)) {
        event.preventDefault();
        openBrowse(getItem(event.target));
        browsePanel.querySelector('.browse-links a')?.focus();
      } else if (event.key === 'Tab' && !event.shiftKey &&
          event.target.matches('.browse-item.is-open button')) {
        event.preventDefault();
        browsePanel.querySelector('.browse-links a')?.focus();
      }
    });
    browseNav.addEventListener('focusout', event => {
      if (!browseNav.contains(event.relatedTarget)) closeBrowse();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && activeBrowse) closeBrowse(browseNav.contains(document.activeElement));
    });
    browseScrim.addEventListener('pointerdown', event => event.preventDefault());
    browseScrim.addEventListener('click', () => closeBrowse(browseNav.contains(document.activeElement)));
    document.addEventListener('pointerdown', event => {
      if (event.target !== browseScrim && !browseNav.contains(event.target)) closeBrowse();
    });
  }

  function priceFor(product) {
    if (product.price === null) return '';
    const price = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.price);
    return (product.from ? 'от ' : '') + price + ' BYN';
  }

  function cardModel(product) {
    return { product, href: route({ product: product.sku }), price: priceFor(product) };
  }

  const favoriteListeners = new Set();
  let redrawSaved;
  const favoriteStore = {
    has: sku => favorites.has(sku),
    subscribe(listener) {
      favoriteListeners.add(listener);
      return () => { favoriteListeners.delete(listener); };
    },
    toggle(sku) {
      if (favorites.has(sku)) favorites.delete(sku);
      else favorites.add(sku);
      try { localStorage.setItem(localPrefix, JSON.stringify([...favorites])); } catch {}
      favoriteListeners.forEach(listener => listener());
      if (!query.has('product') && query.has('saved')) redrawSaved?.(sku);
    },
  };

  function renderProduct(sku) {
    if (!Object.hasOwn(store.products, sku)) {
      page('Товар не найден', [['Товар', '']], '<p class="empty-state">Вернитесь в каталог, чтобы выбрать товар.</p><a class="store-link" href="?section=all">Каталог</a>');
      return;
    }

    const product = store.products[sku];
    const detail = window.GS_PRODUCT_DETAILS?.[sku] || {};
    const category = Object.entries(store.categories).find(([, value]) => value.products?.includes(sku));
    const related = (category?.[1].products || []).filter(id => id !== sku).slice(0, 8);
    const complements = category?.[0] === 'vetrovki' ? ['briuki', 'futbolki', 'shapki', 'riukzaki', 'trenirovochnye-perchatki', 'krossovki'] : [];
    const productHref = id => store.products[id] ? route({ product: id }) : base + '/product/' + id;
    document.title = product.title + ' — GOODSPORTS.BY';
    document.body.classList.add('is-product');
    mountProductPage(main, {
      product,
      price: priceFor(product),
      favorites: favoriteStore,
      category: { href: category ? categoryRoute(category[0]) : sectionRoute('all'), label: category ? categoryName(category[0]) : 'Каталог' },
      photos: [...new Set([product.image, ...(detail.photos || [])])].filter(Boolean),
      variants: (detail.variants || []).map(variant => ({
        sku: variant.sku,
        href: productHref(variant.sku),
        label: variant.name || store.products[variant.sku]?.title || variant.sku,
        color: detail.swatches?.[variant.sku],
        image: store.products[variant.sku]?.image,
      })),
      color: detail.color,
      swatch: detail.swatches?.[sku],
      sizes: detail.sizes,
      sizeGuide: detail.sizeGuide,
      kidsHref: detail.kidsVersion ? productHref(detail.kidsVersion) : undefined,
      specs: detail.specs?.length ? detail.specs : [['Бренд', product.brand], ['Артикул', sku]].filter(([, value]) => value),
      description: detail.description,
      reviews: detail.reviews,
      rating: detail.rating,
      isNew: store.home.new.includes(sku),
      deliveryHref: base + '/info/dostavka-i-oplata',
      warrantyHref: base + '/info/garantiya',
      complements: complements.map(key => ({ href: categoryRoute(key), label: categoryName(key) })),
      related: related.map(id => cardModel(store.products[id])),
    });
  }

  const bannerCopy = [
    {
      key: 'football', title: 'Играй в своём', eyebrow: 'KELME · Leave Your Mark',
      description: 'Спортивная форма, обувь, экипировка оптом и в розницу', action: 'Смотреть каталог',
    },
    {
      key: 'futsal', title: 'Футзалки', description: 'Для точных пасов и молниеносных ударов', action: 'Выбрать модель',
    },
    {
      key: 'dealers', title: 'Ищете надёжного поставщика?', description: 'Давайте расти вместе!', action: 'Стать дилером',
      benefits: 'Сертифицированный продукт · Персональный менеджер · Стабильные поставки точно в срок',
      offer: 'Скидка 50% на первый заказ',
    },
    {
      key: 'teams', title: 'Экипировка команд под ключ', action: 'Получить расчёт',
      benefits: 'Разработка дизайна · Более 500 000 ед. в наличии · Нанесение за 5–7 дней · Размеры от 110 до 14XL',
      offer: 'Скидка до 50% при заказе оптом',
    },
  ];

  const homeRows = [];

  function renderHome() {
    const slides = store.hero.map((slide, index) => ({
      ...bannerCopy[index], label: slide.label, href: originalOrCategory(slide.url),
    }));
    const heroHtml = '<section class="hero" aria-label="Предложения GOODSPORTS"></section>';
    const quickTiles = [store.blocks[0].tiles[0], store.blocks[0].tiles[1], store.blocks[1].tiles[0],
      store.blocks[2].tiles[0], store.blocks[3].tiles[0], store.blocks[4].tiles[0]];
    const quick = '<section class="quick-categories"><div class="section-head"><h2>Категории</h2><a href="?section=all">Весь каталог</a></div>' +
      '<div class="quick-grid">' + quickTiles.map(tile => '<a href="' + safe(originalOrCategory(tile.url)) + '"><img src="' +
      safe(tile.image) + '" alt="" width="160" height="100"><strong>' + safe(tile.label) + '</strong></a>').join('') + '</div></section>';
    const coverage = [['FG', 'Натуральный газон', 'butsy'], ['AG', 'Искусственный газон', 'butsy'],
      ['TF', 'Короткий ворс', 'shipovki'], ['IN', 'Спортивный зал', 'futzalki']];
    const coverageHTML = '<section class="home-coverage"><div class="section-head"><h2>Подберите бутсы по покрытию</h2></div><div class="coverage-grid">' +
      coverage.map(([code, label, key]) => '<a href="' + safe(route({ category: key, sole: code })) + '"><img src="media/guide/' + code + '.webp" width="160" height="160" loading="lazy" alt=""><strong>' + code + '</strong><span>' + label + '</span></a>').join('') + '</div></section>';
    const promo = '<section class="home-promo" aria-label="Подборки GoodSports"></section>';
    const brands = '<section class="home-brands"><div class="section-head"><h2>Бренды</h2><a href="?section=brands">Все бренды</a></div>' +
      '<div class="brand-grid">' + [['KELME', '31b84d770194dd'], ['FN', '2750c46b01f9a2']].map(([name, photo]) => '<a class="brand-feature" href="' + safe(route({ brand: name })) + '"><strong>' + name + '</strong><img src="media/' + photo + '.webp" loading="lazy" alt=""></a>').join('') + '</div></section>';
    main.innerHTML = '<div class="shell home-lead">' + heroHtml + quick + '</div><div class="shell home-sections">' +
      homeRow('Новинки', store.home.new, 'Новинка', sectionRoute('new')) + coverageHTML + promo +
      '<section class="team-offer"><div><h2>Экипировка команд под ключ</h2><p>Оптовые цены для команд от 30 ед.</p></div>' +
      '<a class="primary" href="' + base + '/contacts">Командам</a><a class="team-dealer" href="' + base + '/partner">Дилерам</a></section>' +
      homeRow('Хиты продаж', store.home.hits, 'Хит продаж') + brands +
      '<section class="home-categories"><div class="section-head"><h2>Каталог экипировки</h2><a href="?section=all">Все товары</a></div><div class="home-group-grid">' +
      store.blocks.map(block => '<details class="equipment-group"><summary>' + safe(block.label) + '</summary><div class="equipment-links"><a class="equipment-all" href="' +
        safe(originalOrCategory(block.url)) + '">Весь раздел</a>' + block.tiles.map(tile => '<a class="home-tile" href="' + safe(originalOrCategory(tile.url)) +
          '"><img src="' + safe(tile.image) + '" alt="" loading="lazy" width="78" height="66"><div><strong>' +
          safe(tile.label) + '</strong><span>' + safe(tile.detail) + '</span></div></a>').join('') + '</div></details>').join('') +
      '</div></section><section class="service-section"><h2>Покупателям</h2><div class="service-links">' +
      [['pay', 'Оплата', 'Картой, наличными или по безналу', '/info/dostavka-i-oplata'],
       ['truck', 'Доставка по Беларуси', 'Сроки и стоимость', '/info/dostavka-i-oplata'],
       ['store', 'Самовывоз в Минске', 'Адреса и часы работы', '/contacts']].map(([symbol, title, detail, path]) =>
        '<a href="' + base + path + '">' + icon(symbol) + '<div><strong>' + title + '</strong><span>' + detail + '</span></div></a>').join('') +
      '</div></section></div>';

    mountHomeBanner(main.querySelector('.hero'), { slides, catalogHref: sectionRoute('all') });
    mountPromoBanners(main.querySelector('.home-promo'), { slides: slides.slice(1, 3) });
    main.querySelectorAll('[data-home-row]').forEach((node, index) => {
      mountProductCards(node, { ...homeRows[index], favorites: favoriteStore });
    });
  }

  function homeRow(title, ids, badge, more) {
    homeRows.push({ cards: ids.map(id => cardModel(store.products[id])), badge });
    return '<section><div class="section-head"><h2>' + safe(title) + '</h2>' +
      (more ? '<a href="' + safe(more) + '">Смотреть все</a>' : '') +
      '</div><div class="product-row" data-home-row></div></section>';
  }

  function page(title, crumbs, html) {
    document.title = title + ' — GOODSPORTS.BY';
    main.innerHTML = '<div class="shell list-page"><nav class="breadcrumb" aria-label="Навигационная цепочка"><a href="./">Главная</a>' +
      crumbs.map(([label, url]) => icon('chevron-right') + (url ? '<a href="' + safe(url) + '">' + safe(label) + '</a>' :
        '<span' + (label === title ? ' aria-current="page"' : '') + '>' + safe(label) + '</span>')).join('') +
      '</nav><h1 class="page-title" tabindex="-1">' + safe(title) + '</h1>' + html + '</div>';
  }

  function idsFor(keys, audience) {
    const matched = keys.flatMap(key => store.categories[key]?.products || []);
    return [...new Set(matched)].filter(sku => {
      const tags = store.products[sku].audience;
      if (!audience || !tags.length) return true;
      if (audience === 'adults') return tags.includes('men') || tags.includes('women');
      return tags.includes(audience);
    });
  }

  function listProducts(ids) {
    if (!ids.length) return '';
    const brands = [...new Set(ids.map(sku => store.products[sku].brand).filter(Boolean))].sort();
    return '<div class="results-layout"><div class="list-actions"><span class="product-count" id="product-count" aria-live="polite"></span>' +
      '<div class="filter-controls"><label>Бренд <select id="brand-filter"><option value="">Все</option>' +
      brands.map(brand => '<option>' + safe(brand) + '</option>').join('') +
      '</select></label><label>Сортировка <select id="sort-products"><option value="">По умолчанию</option><option value="low">Сначала дешевле</option>' +
      '<option value="high">Сначала дороже</option></select></label></div></div>' +
      '<div id="product-list" class="product-grid"></div><div id="more-products" class="end-link" hidden><button type="button" class="store-link">Показать ещё</button></div></div>';
  }

  function bindList(ids, displayLimit = 32) {
    const list = document.querySelector('#product-list');
    if (!list) return;
    const brand = document.querySelector('#brand-filter');
    const order = document.querySelector('#sort-products');
    const more = document.querySelector('#more-products');
    let limit = displayLimit;
    function draw() {
      const visibleIds = query.has('saved') ? ids.filter(favoriteStore.has) : ids;
      const items = visibleIds.map(sku => store.products[sku]).filter(product => !brand.value || brand.value === product.brand);
      if (order.value) items.sort((a,b) => {
        if (a.price === null) return b.price === null ? 0 : 1;
        if (b.price === null) return -1;
        return order.value === 'low' ? a.price - b.price : b.price - a.price;
      });
      mountProductCards(list, { cards: items.slice(0, limit).map(cardModel), favorites: favoriteStore });
      document.querySelector('#product-count').textContent = 'Моделей в подборке: ' + items.length;
      more.hidden = limit >= items.length;
    }
    if (query.has('saved')) {
      redrawSaved = sku => {
        const buttons = [...list.querySelectorAll('[data-save]')];
        const index = buttons.findIndex(button => button.dataset.save === sku);
        const next = buttons[index + 1] || buttons[index - 1];
        if (favorites.size) draw();
        else {
          unmountProductCards(list);
          renderSaved();
        }
        requestAnimationFrame(() => {
          if (next?.isConnected) next.focus();
          else main.querySelector('h1')?.focus();
        });
      };
    }
    brand.addEventListener('change', () => { limit = displayLimit; draw(); });
    order.addEventListener('change', () => { limit = displayLimit; draw(); });
    more.addEventListener('click', () => {
      const previous = list.children.length;
      limit += displayLimit;
      draw();
      list.children[previous]?.querySelector('a')?.focus({ preventScroll: true });
    });
    draw();
  }

  function chips(keys, audience, tab) {
    return '<div class="category-links">' + keys.map(key => '<a class="category-chip" href="' +
      safe(categoryRoute(key, audience, tab)) + '">' + safe(categoryName(key)) + icon('chevron-right') + '</a>').join('') + '</div>';
  }

  function externalLink(url, name) {
    return '<div class="end-link"><a class="store-link" href="' + safe(url) + '">' + safe(name) + '</a></div>';
  }

  function sectionName(tab, audience) {
    return tab.id === 'adults' ? audiences[audience] || tab.name : tab.name;
  }

  function premiumIds(keys) {
    return [...new Set(keys.flatMap(key => {
      const priced = idsFor([key]).filter(sku => store.products[sku].price > 0)
        .sort((a, b) => store.products[b].price - store.products[a].price);
      return priced.slice(0, Math.ceil(priced.length / 3));
    }))].sort((a, b) => store.products[b].price - store.products[a].price);
  }

  function renderGroup(group, tab, audience) {
    const ids = tab.id === 'premium' ? premiumIds(group.items) : idsFor(group.items, audience);
    page(group.title, [['Каталог', sectionRoute('all')], [sectionName(tab, audience), sectionRoute(tab.id, audience)], [group.title, '']],
      chips(group.items, audience, tab.id) + (ids.length ? '<h2 class="list-heading">Подборка товаров</h2>' : '') +
      listProducts(ids) + (group.landing ? externalLink(store.categories[group.landing].url, 'Ассортимент на GOODS­PORTS.BY') : ''));
    bindList(ids);
  }

  function renderCategory(key, audience, from) {
    const cat = store.categories[key];
    const title = categoryName(key);
    const trail = [['Каталог', sectionRoute('all')]];
    if (browseSections.has(from)) trail.push([sectionName(browseSections.get(from), audience), sectionRoute(from, audience)]);
    if (audience && trail.at(-1)?.[0] !== audiences[audience]) trail.push([audiences[audience], '']);
    trail.push([title, '']);
    const sole = query.get('sole');
    const hasSole = /^(FG|AG|TF|IN)$/.test(sole || '');
    const candidates = from === 'premium' ? premiumIds([key]) : idsFor([key], audience);
    const ids = hasSole ? candidates.filter(sku => {
      const model = store.products[sku];
      const type = window.GS_PRODUCT_DETAILS?.[sku]?.specs?.find(([name]) => name === 'Тип подошвы')?.[1];
      return new RegExp('\\b' + sole + '\\b', 'i').test(type || model.title);
    }) : candidates;
    const nativeUrl = cat.variants?.[audience] || cat.url;
    const selection = ids.length ? listProducts(ids) + externalLink(nativeUrl, 'Весь ассортимент на GOODS­PORTS.BY') :
      '<div class="empty-state"><strong>Подборка для этого раздела пока недоступна</strong><p>' +
      (cat.unverified ? 'Проверьте раздел в действующем каталоге магазина.' : 'Товары и наличие можно проверить на сайте магазина.') +
      '</p><a class="store-link" href="' + safe(cat.unverified ? base + '/products' : nativeUrl) + '">Открыть GOODS­PORTS.BY</a>' +
      (cat.unverified ? ' <a class="more-link" href="' + safe(nativeUrl) + '">Исходная ссылка категории</a>' : '') + '</div>';
    const rootTab = tabs.find(tab => tab.landing === key);
    page(title, trail, (hasSole ? '<p class="page-description">Подошва ' + safe(sole) + ' · <a class="more-link" href="' +
      safe(categoryRoute(key, audience, from)) + '">Все варианты</a></p>' : '') + (rootTab ? '<div class="list-groups">' +
      rootTab.groups.map(group => groupHTML(group, audience, rootTab.id, true)).join('') + '</div>' : '') + selection);
    bindList(ids);
  }

  function renderSports() {
    const title = 'Виды спорта';
    const tiles = sports.map(sport => '<a class="sport-tile" data-tone="' + sport.tone + '" href="' +
      safe(groupRoute(sport.id)) + '"><span class="sport-tile-text"><strong>' + safe(sport.title) +
      '</strong><span>' + safe(sport.detail) + '</span></span><img src="' + safe(sport.image) +
      '" alt="" width="270" height="270" decoding="async" loading="lazy"></a>').join('');
    page(title, [['Каталог', sectionRoute('all')], [title, '']], '<div class="sport-grid">' + tiles + '</div>');
  }

  function renderBrands(name) {
    const brands = [...new Set(Object.values(store.products).map(product => product.brand).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'ru'));
    const title = 'Бренды';
    if (brands.includes(name)) {
      const ids = Object.values(store.products).filter(product => product.brand === name).map(product => product.sku);
      page(name, [[title, sectionRoute('brands')], [name, '']], listProducts(ids) +
        externalLink(base + '/search?q=' + encodeURIComponent(name), 'Искать на GOODSPORTS.BY'));
      bindList(ids);
      return;
    }
    const popular = primaryBrands.filter(brand => brands.includes(brand));
    const links = names => '<div class="brand-grid">' + names.map(brand => '<a class="category-chip" href="' +
      safe(route({ brand })) + '">' + safe(brand) + '</a>').join('') + '</div>';
    page(title, [[title, '']], links(popular) + '<h2 class="list-heading">Все бренды</h2>' + links(brands));
  }

  function renderSection(id, audience) {
    if (id === 'sports') return renderSports();
    if (id === 'brands') return renderBrands();
    const selected = browseSections.get(id);
    const title = selected ? sectionName(selected, audience) : (id === 'new' ? 'Новинки' : 'Каталог');
    const keys = selected?.groups.flatMap(group => group.items) || [];
    const ids = id === 'premium' ? premiumIds(keys) : selected ? idsFor(keys, audience) :
      id === 'new' ? store.home.new : [...new Set([...store.home.new, ...store.home.hits, ...Object.keys(store.products)])];
    const menu = selected ? '<div class="list-groups">' +
      selected.groups.map(group => groupHTML(group, audience, selected.id, true)).join('') + '</div>' :
      id === 'new' ? '' : '<nav class="department-index" aria-label="Разделы каталога">' + tabs.map(tab => '<a href="' +
        safe(sectionRoute(tab.id, tab.audience)) + '"><img src="media/guide/' + tab.id + '.webp" width="72" height="72" loading="lazy" alt=""><span>' + safe(tab.name) + '</span></a>').join('') + '</nav>';
    const description = id === 'premium' ? '<p class="page-description">Подборка моделей из верхнего ценового сегмента каталога.</p>' : '';
    page(title, [[title, '']], description + menu + (id === 'new' ? '' : '<h2 class="list-heading">Подборка товаров</h2>') + listProducts(ids) +
      externalLink(id === 'new' ? base + '/new' : selected?.landing ? store.categories[selected.landing].url : base + '/products',
        'Смотреть товары на GOODS­PORTS.BY'));
    bindList(ids);
  }

  function normalize(value) {
    return String(value).toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
  }

  function renderSearch(text) {
    document.querySelector('#site-query').value = text;
    const words = normalize(text).split(/\s+/).filter(Boolean);
    const matches = data => words.length && words.every(word => normalize(data).includes(word));
    const categoryKeys = Object.keys(store.categories).filter(key => matches([categoryName(key), searchAliases[key]].join(' ')));
    const ids = Object.values(store.products).filter(product => matches([product.title, product.brand, product.sku, product.alt].join(' '))).map(product => product.sku);
    const categoryResults = categoryKeys.length ? '<h2 class="list-heading">Категории</h2>' + chips(categoryKeys) : '';
    const productResults = ids.length ? '<h2 class="list-heading">Товары</h2>' + listProducts(ids) : '';
    page('Поиск: «' + text + '»', [['Поиск', '']], categoryResults + productResults +
      (!categoryResults && !productResults ? '<div class="empty-state"><strong>Совпадений нет</strong><p>Попробуйте название товара, бренд или артикул.</p></div>' : '') +
      externalLink(base + '/search?q=' + encodeURIComponent(text), 'Искать на GOODS­PORTS.BY'));
    bindList(ids);
  }

  function renderSaved() {
    const ids = [...favorites];
    page('Избранное', [['Избранное','']], ids.length ? listProducts(ids) :
      '<div class="empty-state"><strong>Список пока пуст</strong><p>Нажмите на сердце рядом с товаром, чтобы сохранить его здесь.</p><a class="store-link" href="?section=all">Открыть каталог</a></div>');
    bindList(ids);
  }

  iconsIn(document);
  initBrowse();
  initMobileHeader(header, dialog, mobile);
  mobileCatalogTrigger.addEventListener('click', openCatalog);
  const audience = cleanAudience(query.get('audience'));
  const category = query.get('category');
  const section = query.get('section');
  const group = groupById.get(query.get('group'));
  const searchText = query.get('q')?.trim();
  if (query.has('product')) renderProduct(query.get('product'));
  else if (searchText) renderSearch(searchText);
  else if (query.has('saved')) renderSaved();
  else if (category && Object.hasOwn(store.categories, category)) renderCategory(category, audience, query.get('from'));
  else if (group) renderGroup(group.group, group.tab, audience || group.tab.audience);
  else if (query.has('brand')) renderBrands(query.get('brand'));
  else if (section) renderSection(section, audience || catalogById.get(section)?.audience);
  else renderHome();

  // Keep the list position on its own history entry when opening a product.
  main.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
    const url = new URL(link.href);
    if (url.pathname !== location.pathname || url.origin !== location.origin || !url.searchParams.has('product')) return;
    history.replaceState({ ...history.state, productReturnY: window.scrollY }, '');
    history.scrollRestoration = 'manual';
  });
  window.addEventListener('pageshow', async () => {
    const position = history.state?.productReturnY;
    if (!Number.isFinite(position)) return;
    await document.fonts.ready;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.scrollTo({ top: position, behavior: 'instant' });
      const { productReturnY, ...state } = history.state || {};
      history.replaceState(state, '');
      history.scrollRestoration = 'auto';
    }));
  });

  const nav = document.querySelector('.mobile-nav');
  if (nav && main.querySelector('.hero')) nav.querySelector('a[href="./"]').setAttribute('aria-current', 'page');
  else if (nav && query.has('saved')) nav.querySelector('a[href="?saved=1"]').setAttribute('aria-current', 'page');
  else if (category || group || section || query.has('brand')) mobileCatalogTrigger.setAttribute('aria-current', 'true');

  if (query.has('menu')) {
    selectedTab = catalogById.get(query.get('menu')) || tabs[0];
    selectedAudience = selectedTab.audience || '';
    openCatalog();
  }
}
