(() => {
  'use strict';

  const store = window.GS_STORE;
  const tabs = window.GS_CATALOG;
  const { sports, collections } = window.GS_BROWSE;
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#catalog-dialog');
  const catalogContent = document.querySelector('#catalog-content');
  const catalogTrigger = document.querySelector('#catalog-trigger');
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
    menu:'M3 6h18M3 12h18M3 18h18', close:'m6 6 12 12M18 6 6 18',
    search:'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 5 5',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
    heart:'M20.8 8.6c0 3.9-8.8 9.4-8.8 9.4S3.2 12.5 3.2 8.6a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z',
    cart:'M2 4h3l2.2 11h11.3l2-7H6m3 12h.01m8 0h.01',
    home:'m3 10 9-7 9 7v11h-7v-7h-4v7H3Z',
    share:'M12 16V3m-4 4 4-4 4 4M5 10v11h14V10',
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
    '" aria-controls="catalog-content" aria-pressed="false">' + icon(tab.icon) + '<span>' + safe(tab.name) +
    '</span><span data-icon="chevron-right"></span></button>').join('');

  function showCatalog(tab = selectedTab) {
    if (tab !== selectedTab) selectedAudience = tab.audience || '';
    selectedTab = tab;
    const audience = selectedAudience;
    document.querySelector('#catalog-title').textContent = tab.name;
    document.querySelector('#catalog-audience').innerHTML = tab.id === 'adults'
      ? ['adults','women','men'].map(context => '<button type="button" data-audience="' + context +
        '" aria-pressed="' + (audience === context) + '">' + audiences[context] + '</button>').join('') : '';
    tabButtons.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tab === tab.id)));

    // Give each complete merchandise group one column so related categories stay together.
    const columns = [[], [], []];
    const weight = [0, 0, 0];
    tab.groups.forEach((group, index) => {
      const column = index < 3 ? index : weight.indexOf(Math.min(...weight));
      columns[column].push(groupHTML(group, audience, tab.id, true));
      weight[column] += Math.min(group.items.length, 7) + 2;
    });
    const feature = menuFeature(tab.id, audience);
    if (feature) columns[weight.indexOf(Math.min(...weight))].push(feature);
    catalogContent.innerHTML = '<div class="catalog-columns">' + columns.map(column =>
      '<div class="catalog-column">' + column.join('') + '</div>').join('') +
      '</div><div class="end-link"><a class="store-link" href="' + safe(sectionRoute(tab.id, audience)) +
      '">Весь раздел</a></div>';
    catalogContent.scrollTop = 0;
  }

  function groupHTML(group, audience, tab, compact = false) {
    const path = groupRoute(group.id, audience);
    const cap = compact ? 7 : group.items.length;
    const links = group.items.slice(0, cap).map(key =>
      '<a class="catalog-link" href="' + safe(categoryRoute(key, audience, tab)) + '">' + safe(categoryName(key)) + '</a>').join('');
    return '<div class="catalog-group' + (compact ? '' : ' list-group') + '"><h3><a href="' + safe(path) +
      '">' + safe(group.title) + '</a></h3>' + links +
      (group.items.length > cap ? '<a class="catalog-link catalog-more" href="' + safe(path) + '">Смотреть все</a>' : '') + '</div>';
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
    const header = document.querySelector('#header');
    if (header.getBoundingClientRect().bottom < header.offsetHeight / 2) window.scrollTo(0, 0);
    catalogTrigger.querySelector('[data-icon]').innerHTML = icon('close');
    catalogTrigger.setAttribute('aria-expanded', 'true');
    dialog.style.setProperty('--dialog-top', Math.max(header.getBoundingClientRect().bottom, 0) + 'px');
    dialog.dataset.stage = 'sections';
    showCatalog();
    dialog.showModal();
    tabButtons.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  catalogTrigger.addEventListener('click', openCatalog);
  dialog.addEventListener('close', () => {
    catalogTrigger.setAttribute('aria-expanded', 'false');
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
        document.querySelector('#catalog-back').focus();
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
      '"><a href="' + safe(browseHref(item)) + '"' + (currentSection === item.section &&
      (!item.audience || item.audience === (currentAudience || 'kids')) ? ' aria-current="true"' : '') + '>' +
      safe(item.name) + '</a><button type="button" aria-expanded="false" aria-controls="browse-panel" aria-label="Открыть раздел «' +
      safe(item.name) + '»">' + icon('chevron-down') + '</button></li>').join('');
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
      if (event.target.closest('button')) {
        if (item === activeBrowse) closeBrowse();
        else openBrowse(item);
      } else if ((mobile.matches || matchMedia('(hover: none)').matches) && item !== activeBrowse &&
          !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        openBrowse(item);
      }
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
    document.addEventListener('pointerdown', event => {
      if (!browseNav.contains(event.target)) closeBrowse();
    });
  }

  function priceFor(product) {
    if (product.price === null) return '';
    const price = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.price);
    return (product.from ? 'от ' : '') + price + ' BYN';
  }

  function productCard(product, badge = '') {
    const sku = safe(product.sku);
    const saved = favorites.has(product.sku);
    const href = safe(route({ product: product.sku }));
    return '<article class="card"><a class="card-image" href="' + href + '">' +
      '<img src="' + safe(product.image) + '" alt="' + safe(product.title) + '" loading="lazy" decoding="async" width="300" height="338"></a>' +
      (badge ? '<span class="card-badge">' + safe(badge) + '</span>' : '') +
      '<button class="favorite" type="button" data-save="' + sku +
      '" aria-pressed="' + saved + '" aria-label="Избранное: ' + safe(product.title) + '">' + icon('heart') + '</button>' +
      '<div class="card-body"><div class="card-info"><span class="card-brand">' + safe(product.brand) +
      '</span><strong class="card-price">' + safe(priceFor(product)) + '</strong></div><a class="card-title" href="' +
      href + '">' + safe(product.title) + '</a><a class="card-buy" href="' + href + '">В корзину</a></div></article>';
  }

  function renderProduct(sku) {
    const product = store.products[sku];
    if (!product) {
      page('Товар не найден', [['Товар', '']], '<p class="empty-state">Вернитесь в каталог, чтобы выбрать товар.</p><a class="store-link" href="?section=all">Каталог</a>');
      return;
    }

    const detail = window.GS_PRODUCT_DETAILS?.[sku] || {};
    const photos = [...new Set([product.image, ...(detail.photos || [])])].filter(Boolean);
    const category = Object.entries(store.categories).find(([, value]) => value.products?.includes(sku));
    const variants = (detail.variants || []).map(variant => {
      const model = store.products[variant.sku];
      const url = model ? route({ product: variant.sku }) : base + '/product/' + variant.sku;
      const label = variant.name || model?.title || variant.sku;
      const color = detail.swatches?.[variant.sku];
      if (color) return '<a class="product-swatch" style="--swatch:' + safe(color) + '" aria-label="' + safe(label) + '" href="' + safe(url) + '"></a>';
      return '<a class="product-variant" href="' + safe(url) + '" title="' + safe(label) + '">' +
        (model?.image ? '<img src="' + safe(model.image) + '" alt="' + safe(label) + '" loading="lazy">' : safe(label)) + '</a>';
    }).join('');
    const sizes = detail.sizes?.length ? '<div class="product-size-head"><strong>Размер</strong>' +
      (detail.sizeGuide ? '<a href="' + safe(detail.sizeGuide) + '">Таблица размеров</a>' : '') + '</div>' +
      '<div class="product-sizes" aria-label="Размеры">' + detail.sizes.map(size =>
        '<button type="button" aria-pressed="false"' + (size.available ? '' : ' disabled') + '>' + safe(size.label) + '</button>').join('') +
      '</div>' : '<a class="product-size-link" href="' + safe(product.url) + '">Проверить размеры и наличие в магазине</a>';
    const specs = detail.specs?.length ? detail.specs : [['Бренд', product.brand], ['Артикул', sku]].filter(([, value]) => value);
    const thumbnails = photos.length > 1 ? '<div class="product-thumbs" aria-label="Фотографии товара">' +
      photos.map((photo, i) => '<button type="button" aria-label="Фото ' + (i + 1) + '" aria-pressed="' + (i === 0) +
        '"><img src="' + safe(photo) + '" alt="" loading="lazy"></button>').join('') + '</div>' : '';
    const purchase = '<a class="primary product-cta" aria-label="В корзину на GOODSPORTS.BY" href="' + safe(product.url) + '">В корзину</a>';
    const deliveryUrl = base + '/info/dostavka-i-oplata';
    const swatch = detail.swatches?.[sku] ? '<span class="product-swatch selected" aria-label="' + safe(detail.color) +
      '" style="--swatch:' + safe(detail.swatches[sku]) + '"></span>' : '';
    const kidsLink = detail.kidsVersion ? '<a class="kids-version" href="' + safe(store.products[detail.kidsVersion] ?
      route({ product: detail.kidsVersion }) : base + '/product/' + detail.kidsVersion) + '">Детский вариант</a>' : '';
    const related = (category?.[1].products || []).filter(id => id !== sku).slice(0, 8);
    const complements = category?.[0] === 'vetrovki' ? ['briuki', 'futbolki', 'shapki', 'riukzaki', 'trenirovochnye-perchatki', 'krossovki'] : [];
    const receipt = '<div class="product-receipt"><div><strong>Самовывоз</strong><span>В магазине, доступна оплата при получении</span></div>' +
      '<div><strong>Доставка по Беларуси</strong><span>Стоимость и сроки для вашего адреса</span></div>' +
      '<div><strong>Рассрочка</strong><span>Доступность и условия оплаты</span></div>' +
      '<a href="' + deliveryUrl + '">Условия получения и оплаты</a></div>';
    document.title = product.title + ' — GOODSPORTS.BY';
    document.body.classList.add('is-product');
    main.innerHTML = '<div class="shell product-page"><nav class="breadcrumb" aria-label="Навигационная цепочка"><a href="./">Главная</a>' +
      icon('chevron-right') + '<a href="' + safe(category ? categoryRoute(category[0]) : sectionRoute('all')) + '">' +
      safe(category ? categoryName(category[0]) : 'Каталог') + '</a>' + icon('chevron-right') +
      '<span aria-current="page">' + safe(product.title) + '</span></nav>' +
      '<div class="product-layout"><div class="product-gallery"><div class="product-media"><a class="product-photo" href="' + safe(photos[0]) + '" aria-label="Открыть фотографию товара">' +
      '<img id="product-photo" src="' + safe(photos[0]) + '" alt="' + safe(product.title) + '" fetchpriority="high"></a>' +
      (store.home.new.includes(sku) ? '<span class="product-tag">Новинка</span>' : '') +
      '<button type="button" class="product-save" data-save="' + safe(sku) + '" aria-pressed="' + favorites.has(sku) +
      '" aria-label="Избранное: ' + safe(product.title) + '">' + icon('heart') + '</button>' +
      '<button type="button" class="product-share" data-share>' + icon('share') + 'Поделиться</button></div>' + thumbnails + '</div>' +
      '<div class="product-intro">' + (detail.rating ? '<div class="product-rating"><a href="#product-reviews">★ ' + safe(detail.rating + ' · ' + detail.reviews) + '</a></div>' : '') +
      '<h1>' + safe(product.title) + '</h1><div class="product-meta"><strong>' + safe(product.brand) + '</strong><span>Арт. ' + safe(sku) + '</span></div><div class="product-price">' + safe(priceFor(product)) + '</div></div>' +
      '<div class="product-choices">' + ((detail.color || variants) ? '<div class="product-colors"><strong>Цвет' +
        (detail.color ? ' · ' + safe(detail.color) : '') + '</strong><div>' + swatch + variants + '</div></div>' : '') + sizes + kidsLink +
      '<div class="product-buy">' + purchase + '</div><div class="product-status" role="status"></div>' + receipt + '</div></div>' +
      '<div class="product-details">' + (detail.description ? '<details open><summary>Описание</summary><p>' + safe(detail.description) + '</p></details>' : '') +
      '<details><summary>Характеристики</summary><dl>' + specs.map(([name, value]) => '<div><dt>' + safe(name) + '</dt><dd>' + safe(value) + '</dd></div>').join('') + '</dl></details>' +
      '<details><summary>Оплата и доставка</summary><p><a href="' + base + '/info/dostavka-i-oplata">Условия доставки, оплаты и самовывоза</a></p></details>' +
      '<details><summary>Гарантия и возврат</summary><p><a href="' + base + '/info/garantiya">Условия гарантии и возврата</a></p></details>' +
      (detail.reviews ? '<details id="product-reviews"><summary>' + safe(detail.reviews) + '</summary><p><a href="' +
        safe(product.url) + '#pdp-tab-reviews">Читать отзывы в магазине</a></p></details>' : '') + '</div>' +
      (complements.length ? '<section class="product-related"><div class="section-head"><h2>С этим товаром покупают</h2></div>' + chips(complements) + '</section>' : '') +
      (related.length ? '<div class="product-related">' + homeRow('Похожие товары', related, '', categoryRoute(category[0])) + '</div>' : '') +
      '<div class="product-bottom"><strong>' + safe(priceFor(product)) + '</strong>' + purchase + '</div></div>';

    const photo = document.querySelector('#product-photo');
    const photoButtons = [...main.querySelectorAll('.product-thumbs button')];
    photoButtons.forEach((button, index) => button.addEventListener('click', () => {
      photo.src = photos[index];
      photo.parentElement.href = photos[index];
      photoButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    }));
    const sizeButtons = [...main.querySelectorAll('.product-sizes button:not([disabled])')];
    sizeButtons.forEach(button => button.addEventListener('click', () => {
      sizeButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      main.querySelector('.product-status').textContent = 'Размер ' + button.textContent + ' выбран для просмотра. Подтвердите его в магазине.';
    }));
    main.querySelector('[data-share]').addEventListener('click', async () => {
      const status = main.querySelector('.product-status');
      try {
        if (navigator.share) await navigator.share({ title: product.title, url: location.href });
        else {
          await navigator.clipboard.writeText(location.href);
          status.textContent = 'Ссылка скопирована';
        }
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = 'Ссылку можно скопировать из адресной строки.';
      }
    });
  }

  main.addEventListener('click', event => {
    const saveButton = event.target.closest('[data-save]');
    if (!saveButton) return;
    const sku = saveButton.dataset.save;
    if (favorites.has(sku)) favorites.delete(sku);
    else favorites.add(sku);
    try { localStorage.setItem(localPrefix, JSON.stringify([...favorites])); } catch {}
    main.querySelectorAll('[data-save]').forEach(button => {
      if (button.dataset.save === sku) button.setAttribute('aria-pressed', String(favorites.has(sku)));
    });
    const savedCard = saveButton.closest('.card');
    if (query.has('saved') && savedCard && !query.has('product')) {
      const next = savedCard.nextElementSibling?.querySelector('[data-save]');
      savedCard.remove();
      const count = document.querySelector('#product-count');
      if (count) count.textContent = 'Моделей: ' + favorites.size;
      if (!favorites.size) renderSaved();
      (next || document.querySelector('#main h1'))?.focus();
    }
  });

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

  function bannerImage(slide) {
    return 'media/banner-' + slide.key + '.webp';
  }

  function renderHome() {
    const slides = store.hero.map((slide, index) => ({ ...slide, ...bannerCopy[index] }));
    const first = slides[0];
    const heroHtml = '<section class="hero shell" aria-label="Предложения GOODSPORTS">' +
      '<div class="hero-banner" data-banner="' + first.key + '">' +
      '<img id="hero-photo" width="1440" height="480" fetchpriority="high" src="' + bannerImage(first) + '" alt="">' +
      '<div class="hero-copy"><a class="hero-eyebrow" id="hero-collection" href="' + safe(first.url) + '">' + safe(first.eyebrow) + '</a>' +
      '<div class="hero-message" aria-live="polite"><h1 id="hero-title">' + safe(first.title) + '</h1>' +
      '<p id="hero-description">' + safe(first.description) + '</p><p id="hero-benefits" hidden></p><p id="hero-offer" hidden></p></div>' +
      '<a class="primary" id="hero-action" href="?section=all">' + safe(first.action) + '</a></div></div>' +
      '<div class="hero-options" aria-label="Выбрать предложение">' + slides.map((slide, index) =>
        '<button type="button" data-slide="' + index + '" aria-pressed="' + (index === 0) + '">' + safe(slide.label) + '</button>').join('') + '</div></section>';
    const quickTiles = [store.blocks[0].tiles[0], store.blocks[0].tiles[1], store.blocks[1].tiles[0],
      store.blocks[2].tiles[0], store.blocks[3].tiles[0], store.blocks[4].tiles[0]];
    const quick = '<section class="quick-categories"><div class="section-head"><h2>Выберите свой спорт</h2><a href="?section=sports">Все виды спорта</a></div>' +
      '<div class="quick-grid">' + quickTiles.map(tile => '<a href="' + safe(originalOrCategory(tile.url)) + '"><img src="' +
      safe(tile.image) + '" alt="" width="160" height="100"><strong>' + safe(tile.label) + '</strong></a>').join('') + '</div></section>';
    const coverage = [['FG', 'Натуральный газон', 'butsy'], ['AG', 'Искусственный газон', 'butsy'],
      ['TF', 'Короткий ворс', 'shipovki'], ['IN', 'Спортивный зал', 'futzalki']];
    const coverageHTML = '<section class="home-coverage"><div class="section-head"><h2>Подберите бутсы по покрытию</h2></div><div class="coverage-grid">' +
      coverage.map(([code, label, key]) => '<a href="' + safe(route({ category: key, sole: code })) + '"><strong>' + code + '</strong><span>' + label + '</span></a>').join('') + '</div></section>';
    const promo = '<section class="home-promo" aria-label="Подборки GoodSports">' + slides.slice(1,3).map(slide =>
      '<a class="promo-banner" data-banner="' + slide.key + '" href="' + safe(originalOrCategory(slide.url)) + '">' +
      '<img src="' + bannerImage(slide) + '" alt="" width="1440" height="480" loading="lazy">' +
      '<span class="promo-copy"><strong>' + safe(slide.title) + '</strong><span>' + safe(slide.offer || slide.description) +
      '</span><span class="promo-action">' + safe(slide.action) + '</span></span></a>').join('') + '</section>';
    const facts = '<div class="home-facts"><a href="' + base + '/info/dostavka-i-oplata">Оплата и доставка</a>' +
      '<a href="' + base + '/contacts">Самовывоз и магазины</a><a href="' + base + '/info/garantiya">Гарантия и возврат</a></div>';
    const brands = '<section class="home-brands"><div class="section-head"><h2>Бренды</h2><a href="?section=brands">Все бренды</a></div>' +
      '<div class="brand-grid">' + ['KELME', 'FN'].map(name => '<a class="category-chip" href="' + safe(route({ brand: name })) + '">' + name + '</a>').join('') + '</div></section>';
    main.innerHTML = heroHtml + '<div class="shell home-sections">' + facts + quick +
      homeRow('Новинки', store.home.new, 'Новинка', sectionRoute('new')) + coverageHTML + promo +
      '<section class="team-offer"><div><h2>Экипировка команд под ключ</h2><p>Оптовые цены для команд от 30 ед.</p></div>' +
      '<a class="store-link" href="' + base + '/contacts">Командам</a><a class="team-dealer" href="' + base + '/partner">Дилерам</a></section>' +
      homeRow('Хиты продаж', store.home.hits, 'Хит продаж') + brands +
      '<section class="home-categories"><div class="section-head"><h2>Каталог экипировки</h2><a href="?section=all">Все товары</a></div><div class="home-group-grid">' +
      store.blocks.map(block => '<article class="home-group"><h3><a href="' + safe(originalOrCategory(block.url)) + '">' + safe(block.label) +
        '</a></h3>' + block.tiles.map(tile => '<a class="home-tile" href="' + safe(originalOrCategory(tile.url)) +
          '"><img src="' + safe(tile.image) + '" alt="" loading="lazy" width="78" height="66"><div><strong>' +
          safe(tile.label) + '</strong><span>' + safe(tile.detail) + '</span></div></a>').join('') + '</article>').join('') +
      '</div></section><div class="home-info"><div><a href="' + base + '/info/dostavka-i-oplata">Оплата</a><p>Наличными, картой или безналичным расчётом</p></div>' +
      '<div><a href="' + base + '/info/dostavka-i-oplata">Доставка</a><p>Курьером и самовывоз</p></div>' +
      '<div><a href="' + base + '/contacts">Наши магазины</a><p>Адреса и время работы</p></div></div></div>';

    const hero = main.querySelector('.hero');
    const banner = hero.querySelector('.hero-banner');
    const photo = hero.querySelector('#hero-photo');
    const collection = hero.querySelector('#hero-collection');
    const action = hero.querySelector('#hero-action');
    const copyFields = ['title', 'description', 'benefits', 'offer'].map(field => [field, hero.querySelector('#hero-' + field)]);
    const heroButtons = [...hero.querySelectorAll('[data-slide]')];

    function setSlide(index) {
      const slide = slides[index];
      banner.dataset.banner = slide.key;
      photo.src = bannerImage(slide);
      collection.hidden = !slide.eyebrow;
      collection.textContent = slide.eyebrow || '';
      collection.href = originalOrCategory(slide.url);
      for (const [field, node] of copyFields) {
        node.textContent = slide[field] || '';
        node.hidden = !slide[field];
      }
      action.href = index === 0 ? sectionRoute('all') : originalOrCategory(slide.url);
      action.textContent = slide.action;
      heroButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }

    heroButtons.forEach((button, index) => button.addEventListener('click', () => setSlide(index)));
  }

  function homeRow(title, ids, badge, more) {
    const heading = '<h2>' + safe(title) + '</h2>';
    return '<section><div class="section-head">' + heading + (more ? '<a href="' + safe(more) + '">Смотреть все</a>' : '') +
      '</div><div class="product-row">' + ids.map(sku => productCard(store.products[sku], badge)).join('') + '</div></section>';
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
    return '<div class="list-actions"><span class="product-count" id="product-count" aria-live="polite"></span>' +
      '<div class="filter-controls"><label>Бренд <select id="brand-filter"><option value="">Все</option>' +
      brands.map(brand => '<option>' + safe(brand) + '</option>').join('') +
      '</select></label><label>Сортировка <select id="sort-products"><option value="">По умолчанию</option><option value="low">Сначала дешевле</option>' +
      '<option value="high">Сначала дороже</option></select></label></div></div>' +
      '<div id="product-list" class="product-grid"></div><div id="more-products" class="end-link" hidden><button type="button" class="store-link">Показать ещё</button></div>';
  }

  function bindList(ids, displayLimit = 32) {
    const list = document.querySelector('#product-list');
    if (!list) return;
    const brand = document.querySelector('#brand-filter');
    const order = document.querySelector('#sort-products');
    const more = document.querySelector('#more-products');
    let limit = displayLimit;
    function draw() {
      const items = ids.map(sku => store.products[sku]).filter(product => !brand.value || brand.value === product.brand);
      if (order.value) items.sort((a,b) => {
        if (a.price === null) return b.price === null ? 0 : 1;
        if (b.price === null) return -1;
        return order.value === 'low' ? a.price - b.price : b.price - a.price;
      });
      list.innerHTML = items.slice(0, limit).map(product => productCard(product)).join('');
      document.querySelector('#product-count').textContent = 'Моделей в подборке: ' + items.length;
      more.hidden = limit >= items.length;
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
      id === 'new' ? '' : '<div class="category-links">' + tabs.map(tab => '<a href="' +
        safe(sectionRoute(tab.id, tab.audience)) + '" class="category-chip">' + safe(tab.name) + icon('chevron-right') + '</a>').join('') + '</div>';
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
  document.querySelector('[data-mobile-catalog]').addEventListener('click', openCatalog);
  document.querySelector('[data-mobile-search]').addEventListener('click', () => {
    document.querySelector('#site-query').focus();
  });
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

  if (query.has('menu')) {
    selectedTab = catalogById.get(query.get('menu')) || tabs[0];
    selectedAudience = selectedTab.audience || '';
    openCatalog();
  }
})();
