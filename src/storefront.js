import { applyAssortment, catalogDetails, newProducts, applySportTitles, stockLabel } from './catalog-data';
import { renderCatalogPage } from './catalog-templates';
import { adultFit, catalogIds, isJunior, matchesFit } from './catalog-products';
import snapshot from './store-snapshot.json';
import { mountBasket } from './basket';
import shoes from './shoe-sizes.json';
import supplement from './catalog-supplement.json';
import selections from './catalog-collections.json';
import { groupDestination, teamLink, tree, treeSections, treeGroups, sectionHref, groupHref, leafKey, leafAudience, leafMarkup, findPath, initCatalogNavigation, catalogUrl, mapUrl, menuThumbnail } from './catalog-navigation';
import { mountHomeBanner, mountPromoBanners, mountProductCards, mountProductPage, unmountProductCards } from './views';
import { initMobileHeader } from './mobile-header';
import { initCatalogFilters } from './catalog-filters';
import { initHeaderVariant } from './header-variant';

export async function startStorefront() {

  const source = window.GS_STORE;
  const tabs = window.GS_CATALOG;
  const main = document.querySelector('#main');
  if (!source || !tabs || !window.GS_BROWSE) {
    main.innerHTML = '<div class="shell empty-state" role="alert"><strong>Витрина не загрузилась</strong><p>Обновите страницу или откройте магазин.</p><a class="store-link" href="https://goodsports.by/">Открыть GOODSPORTS.BY</a></div>';
    return;
  }
  // The published catalog is static. Retain every category URL even when
  // its source page has stopped listing the products from the earlier import.
  const store = { ...source, products: { ...supplement.products, ...source.products, ...shoes.products }, categories: { ...supplement.categories, ...source.categories } };
  applyAssortment(store);
  // Keep upcoming categories searchable and routable before the first product feed.
  // Keep the original snapshot intact when adding verified listings.
  const upcomingPaths = new Map();
  for (const section of tree) {
    for (const group of section.groups) {
      for (const leaf of group.leaves) {
        if (!leaf.pending) continue;
        upcomingPaths.set(leaf.key, {section, group, leaf});
        store.categories[leaf.key] ??= {label:leaf.name, products:[]};
      }
    }
  }
  // Normalize imported unisex flags once, including the text used by search.
  for (const [sku, product] of Object.entries(store.products)) {
    if (adultFit(product) !== 'unisex') continue;
    const label = (product.alt || product.title).split(/ (?:Мужской|Женский|Унисекс|Детский)(?= \/|$)/i)[0];
    store.products[sku] = {...product, audience:['unisex'], alt:label + ' Унисекс'};
  }
  for (const [key, skus] of Object.entries(shoes.extraByCategory)) {
    const category = store.categories[key];
    store.categories[key] = { ...category, products: [...new Set([...category.products, ...skus])] };
  }
  for (const key of snapshot.emptyCategories) {
    if (store.categories[key]) store.categories[key] = { ...store.categories[key], products: [] };
  }
  const details = catalogDetails(store.products, window.GS_PRODUCT_DETAILS);
  // Load galleries and size charts only on a product route.
  const productId = new URLSearchParams(location.search).get('product');
  let content = {};
  if (productId && Object.hasOwn(store.products, productId)) {
    try {
      const data = /^(K?FN)/.test(productId)
        ? await import('./product-content-fn.json') : await import('./product-content.json');
      content = data.default[productId] || {};
    } catch (error) {
      console.warn('Не удалось загрузить дополнительные сведения о товаре', error);
    }
  }
  const { sports, collections } = window.GS_BROWSE;
  const header = document.querySelector('#header');
  const dialog = document.querySelector('#catalog-dialog');
  const mobileCatalogTrigger = document.querySelector('[data-mobile-catalog]');
  const mobile = window.matchMedia('(max-width: 760px)');
  const catalogEntry = mobile.matches ? '?section=all' : catalogUrl;
  // The home page, search and older bookmarks still use store landing slugs.
  const departmentByLanding = new Map(tabs.filter(t=>t.landing).map(t=>[t.landing,t.id]));
  departmentByLanding.set('category/ekipirovka','adults');
  departmentByLanding.set('category/detskaia-ekipirovka','kids');
  const query = new URLSearchParams(location.search);
  // Resolve old shortcuts before building product links and breadcrumbs.
  if (!mobile.matches && !query.has('product') && !query.has('templates')) {
    const oldGroup = query.get('group');
    const sport = sports.find(s=>s.id===oldGroup);
    const match = sport && treeSections.get('sports').groups.find(g=>g.name===sport.title);
    const destination = match || treeGroups.get(oldGroup)?.group || treeGroups.get(query.get('catalog-group'))?.group;
    if (destination && (oldGroup || destination.direct || destination.collection)) {
      query.delete('group');
      query.delete('catalog-group');
      for (const [key,value] of new URLSearchParams(groupDestination(destination))) query.set(key,value);
    } else if (oldGroup === 'sport-fitness') {
      query.delete('group');
      query.set('catalog-section','fitness');
    }
    if ((query.get('section') || query.get('catalog-section')) === 'adults' && ['men','women'].includes(query.get('audience'))) {
      query.delete('catalog-section');
      query.set('section','all');
      query.set('from','adults');
      query.set('fit',query.get('audience'));
      query.delete('audience');
    }
  }
  if (query.get('category') === 'nakolenniki') query.set('category', 'bandazhi');
  // Preserve old bookmarks without reintroducing a redundant menu level.
  if (query.get('catalog-group') === 'sports-racket') {
    query.delete('catalog-group');
    query.set('catalog-section', 'sports');
    history.replaceState(history.state, '', '?' + query + location.hash);
  }
  const selectedSize = treeGroups.get(query.get('catalog-group'))?.group.leaves.find(l => l.size === query.get('size'))?.size;
  const selectionKey = query.get('collection') || query.get('via');
  const currentSelection = Object.hasOwn(selections,selectionKey) ? selections[selectionKey] : null;
  const localPrefix = 'gs-catalog-favorites';
  const base = 'https://goodsports.by';
  const catalogById = new Map(tabs.map(tab => [tab.id, tab]));
  const browseSections = new Map([...tabs, ...collections].map(tab => [tab.id, tab]));
  const groupById = new Map([...browseSections.values()].flatMap(tab =>
    tab.groups.map(group => [group.id, { group, tab }])));
  for (const sport of sports) groupById.set(sport.id, { group: sport, tab: catalogById.get('sports') });
  const audiences = { adults: 'Взрослым', women: 'Женщинам', men: 'Мужчинам', kids: 'Детям' };
  const labels = {
    nakolenniki: 'Бандажи и наколенники',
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
    male:'M15 14a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Zm-1.6-3.9L20 3.5m-6 0h6v6',
    female:'M17.5 8.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM12 14v7m-3.5-3.5h7',
    unisex:'M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM13.6 6.4 18 2m-5 0h5v5M10 15v7m-3-3h6',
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
    vest:'M7 3h2a3 3 0 0 0 6 0h2c0 3 0 6 2 7v11H5V10c2-1 2-4 2-7ZM10 10h4l-3 6',
    tracksuit:'m9 5-4 2-3 12 3 1 3-9v10h8V11l3 9 3-1-3-12-4-2M9 3h6v2l-3 3-3-3ZM12 8v13',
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
    if (!mobile.matches && original.origin === base && departmentByLanding.has(key)) {
      return sectionHref(treeSections.get(departmentByLanding.get(key)));
    }
    return original.origin === base && Object.hasOwn(store.categories, key) ? categoryRoute(key) : url;
  }

  function groupHTML(group, audience, tab, compact = false) {
    const path = groupRoute(group.id, audience);
    const cap = compact ? 7 : group.items.length;
    const links = group.items.slice(0, cap).map(key =>
      '<a class="catalog-link" href="' + safe(categoryRoute(key, audience, tab)) + '">' + safe(categoryName(key)) + '</a>').join('');
    return '<section class="catalog-group' + (compact ? '' : ' list-group') + '"><div class="group-heading"><h3>' +
      safe(group.title) + '</h3><a class="group-all section-link" href="' + safe(path) + '" aria-label="Смотреть все: ' +
      safe(group.title) + '"><span>Смотреть все</span></a></div>' + links + '</section>';
  }

  const shopMenu = document.querySelector('#shop-menu');
  const shopTrigger = document.querySelector('#shop-trigger');
  shopTrigger.addEventListener('click', () => {
    if (dialog.open) dialog.close();
    shopMenu.showModal();
    shopTrigger.setAttribute('aria-expanded', 'true');
  });
  shopMenu.addEventListener('click', event => { if (event.target === shopMenu && event.clientX >= shopMenu.getBoundingClientRect().right) shopMenu.close(); });
  shopMenu.addEventListener('close', () => shopTrigger.setAttribute('aria-expanded', 'false'));
  mobile.addEventListener('change', () => { if (!mobile.matches && shopMenu.open) shopMenu.close(); });

  const primaryBrands = ['KELME', 'FN', 'Puma', 'Asics', 'Adidas', 'JOGEL'];

  function priceFor(product) {
    if (product.unavailable) return 'Нет в наличии';
    if (product.price === null) return '';
    const price = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.price);
    return (product.from ? 'от ' : '') + price + ' BYN';
  }

  const arrivals = [...new Set([...store.home.new, ...newProducts])];
  const badges = new Map([
    ...store.home.hits.map(id => [id, 'Хит продаж']),
    ...arrivals.map(id => [id, 'Новинка']),
  ]);
  function cardModel(product) {
    const params = ['templates','fit','catalog-path','catalog-group','catalog-section','size','collection','via'];
    if (query.has('via') || query.has('category')) params.push('category','from','audience');
    if (!mobile.matches && query.has('filters') && !query.has('product')) params.push('filters');
    const context = Object.fromEntries(params.filter(k=>query.has(k)).map(k=>[k,query.get(k)]));
    if (query.get('section') === 'all' && !mobile.matches) {
      context.section = 'all';
      if (treeSections.has(query.get('from'))) context.from = query.get('from');
    }
    const badge = badges.get(product.sku) || (!product.unavailable && stockLabel(product, details[product.sku]));
    return { product, badge, href: route({ product: product.sku, ...context }), price: priceFor(product) };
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
      page('Товар не найден', [['Товар', '']], '<p class="empty-state">Вернитесь в каталог, чтобы выбрать товар.</p><a class="store-link" href="'+catalogEntry+'">Каталог</a>');
      return;
    }

    const product = store.products[sku];
    const detail = { ...details[sku], ...content };
    if (content.swatches) {
      detail.variants = Object.keys(content.swatches).filter(id => id !== sku).map(sku => ({sku}));
    }
    const directKey = query.get('category');
    const category = store.categories[directKey]?.products?.includes(sku) ? [directKey, store.categories[directKey]]
      : Object.entries(store.categories).find(([, value]) => value.products?.includes(sku));
    const approved = findPath(query.get('catalog-path'));
    const approvedGroup = treeGroups.get(query.get('catalog-group'));
    const allProducts = query.get('section') === 'all';
    const approvedSection = treeSections.get(allProducts ? query.get('from') : query.get('catalog-section'));
    const viaCategory = currentSelection && query.has('via') && Object.hasOwn(store.categories,query.get('category')) && store.categories[query.get('category')].products?.includes(sku);
    const categoryContext = viaCategory
      ? { href:route({category:query.get('category'),from:query.get('from'),audience:query.get('audience'),via:selectionKey}), label:categoryName(query.get('category')) }
      : currentSelection ? {href:route({collection:selectionKey}), label:currentSelection.title}
      : approved && store.categories[leafKey(approved.leaf,store)]?.products?.includes(sku)
      ? { href: route({ category: leafKey(approved.leaf,store), from: approved.section.id, audience: leafAudience(approved.section), 'catalog-path':query.get('catalog-path') }), label: approved.leaf.name }
      : approvedGroup ? { href:groupHref(approvedGroup.group) + (selectedSize ? '&size='+selectedSize : ''),label:approvedGroup.group.name }
      : allProducts ? {href:route({section:'all',from:approvedSection?.id,fit:query.get('fit')}),label:'Все товары'}
      : approvedSection ? {href:sectionHref(approvedSection),label:approvedSection.name}
      : { href: category ? categoryRoute(category[0], directKey && query.get('audience'), directKey && query.get('from')) : catalogEntry, label: category ? categoryName(category[0]) : 'Каталог' };
    if (query.has('templates') && (approvedGroup || approved)) {
      categoryContext.href += '&templates=' + (query.get('templates') === 'clean' ? 'clean' : '1');
    }
    if (query.has('filters') && (approved || approvedGroup || allProducts || directKey)) {
      categoryContext.href += '&filters=' + encodeURIComponent(query.get('filters'));
    }
    if (query.has('fit') && !allProducts && ((approved || approvedGroup)?.section.id === 'adults' ||
        (directKey && (query.get('audience') === 'adults' || query.get('from') === 'adults')))) {
      categoryContext.href += '&fit=' + encodeURIComponent(query.get('fit'));
    }
    const origin = approved?.section || approvedGroup?.section || approvedSection;
    const contextAudience = cleanAudience(query.get('audience')) || (origin && leafAudience(origin)) ||
      (selectionKey?.startsWith('kids-') ? 'kids' : selectionKey === 'team' ? 'adults' : '');
    const relatedKey = viaCategory ? query.get('category') : approved ? leafKey(approved.leaf,store) : category?.[0];
    const relatedFit = contextAudience === 'adults' && Object.hasOwn(fitLabels,query.get('fit')) ? query.get('fit') : contextAudience;
    const related = idsFor([relatedKey], relatedFit, selectionKey).filter(id => id !== sku).slice(0, 8);
    const complements = content.complements ? Object.entries(content.complements) :
      (category?.[0] === 'vetrovki' ? ['briuki', 'futbolki', 'shapki', 'riukzaki', 'trenirovochnye-perchatki', 'krossovki'] : [])
        .map(key => [key, categoryName(key)]);
    const productHref = id => {
      if (!store.products[id]) return base + '/product/' + encodeURIComponent(id);
      // A family link can change age group; do not carry the age filter over.
      return directKey && store.categories[directKey]?.products?.includes(id)
        ? route({ product: id, category: directKey }) : route({ product: id });
    };
    document.title = product.title + ' — GOODSPORTS.BY';
    document.body.classList.add('is-product');
    const specs = detail.specs?.length ? detail.specs : [['Бренд', product.brand], ['Артикул', sku]].filter(([, value]) => value);
    const fitLabel = fitLabels[adultFit(product)];
    const gender = 'Пол / Возраст';
    const attributes = fitLabel ? [...specs.filter(([name]) => name !== gender), [gender, fitLabel]] : specs;
    mountProductPage(main, {
      product,
      price: priceFor(product),
      favorites: favoriteStore,
      category: categoryContext,
      // The store gallery already starts with the full-resolution cover.
      photos: detail.photos?.length ? [...new Set(detail.photos.map(url => url.startsWith('/') ? base + url : url))] : [product.image],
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
      sizeTables: content.tables,
      family: content.family ? { href: productHref(content.family[0]), label: content.family[1] }
        : detail.kidsVersion ? { href: productHref(detail.kidsVersion), label: 'Детский вариант' } : undefined,
      specs: attributes,
      description: detail.description,
      reviews: detail.reviews,
      rating: detail.rating,
      isNew: arrivals.includes(sku),
      deliveryHref: base + '/info/dostavka-i-oplata',
      warrantyHref: base + '/info/garantiya',
      complements: complements.map(([key,label]) => ({label, href: store.categories[key]?.products?.length
        ? categoryRoute(key,contextAudience) : base + '/' + key })),
      related: related.map(id => cardModel(store.products[id])),
    });
  }

  const bannerCopy = [
    {
      key: 'football', title: 'Играй в своём', eyebrow: 'KELME · Leave Your Mark',
      description: 'Спортивная форма, обувь, экипировка оптом и в розницу', action: 'Смотреть каталог',
    },
    {
      key: 'futsal', title: 'Футзалки', description: 'Для точных пасов и молниеносных ударов', action: 'Выбрать футзалки',
    },
    {
      key: 'dealers', title: 'Ищете надёжного поставщика?', description: 'Давайте расти вместе!', action: 'Стать дилером',
      benefits: 'Сертифицированный продукт · Персональный менеджер · Стабильные поставки точно в срок',
      offer: 'Скидка 50% на первый заказ',
    },
    {
      key: 'teams', title: 'Экипировка команд под ключ', action: 'Подобрать форму',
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
    main.classList.add('home-page');
    const quickTiles = [
      ['shirt', 0, 0, 'Футбольная форма'], ['vest', 0, 1, 'Баскетбольная форма'],
      ['tracksuit', 1, 0, 'Спортивные костюмы'], ['shoe', 2, 0, 'Бутсы'],
      ['ball', 3, 0, 'Футбольные мячи'], ['kids', 4, 0, 'Детская форма'],
    ];
    const quick = '<nav class="quick-grid" aria-label="Популярные категории">' +
      quickTiles.map(([symbol, group, index, label]) => {
        const tile = store.blocks[group].tiles[index];
        return '<a href="' + safe(originalOrCategory(tile.url)) + '" aria-label="' + safe(tile.label) + '">' +
          icon(symbol) + '<span>' + label + '</span></a>';
      }).join('') + '</nav>';
    const coverage = [['FG', 'Натуральный газон', 'butsy'], ['AG', 'Искусственный газон', 'butsy'],
      ['TF', 'Короткий ворс', 'shipovki'], ['IN', 'Спортивный зал', 'futzalki']];
    const coverageHTML = '<section class="home-coverage"><div class="section-head"><h2>Где вы играете?</h2></div><div class="shoe-picker">' +
      coverage.map(([code, label, key]) => '<a href="' + safe(route({ category: key, sole: code })) + '" data-pitch="' + code +
        '"><img src="media/guide/shoe-' + code + '.webp" loading="lazy" alt=""><strong>' + label + '</strong><span>' + code + '</span></a>').join('') + '</div></section>';
    const promo = '<section class="home-promo" aria-label="Подборки GoodSports"></section>';
    const marks = [['KELME','kelme.svg'], ['FN','fn.png'], ['Adidas','adidas.png'], ['Puma','puma.png'], ['Asics','asics.jpg'], ['Nike','nike.png']];
    const brands = '<section class="home-brands"><div class="section-head"><h2>Бренды</h2><a class="section-link" href="?section=brands"><span>Все бренды</span></a></div>' +
      '<div class="brand-marks">' + marks.map(([name, file]) => '<a href="' + safe(route({ brand: name })) +
        '"><img src="media/marks/' + file + '" alt="' + name + '" loading="lazy"></a>').join('') + '</div></section>';
    const guides = ['adults', 'clothing', 'shoes', 'balls', 'kids', 'inventory'];
    const equipment = store.blocks.map((block, i) =>
      '<details class="equipment-group"><summary><img src="media/guide/' + guides[i] + '.webp" alt="" width="68" height="68" loading="lazy">' +
      safe(block.label) + icon('chevron-right') + '</summary><div class="equipment-links"><a class="equipment-all section-link" href="' +
      safe(originalOrCategory(block.url)) + '"><span>Весь раздел</span></a>' + block.tiles.map(tile => '<a class="home-tile" href="' + safe(originalOrCategory(tile.url)) +
        '"><img src="' + safe(tile.image) + '" alt="" loading="lazy" width="78" height="66"><div><strong>' +
        safe(tile.label) + '</strong><span>' + safe(tile.detail) + '</span></div></a>').join('') + '</div></details>');
    main.innerHTML = '<div class="shell home-lead">' + heroHtml + quick + '</div><div class="shell home-sections">' +
      homeRow('Новинки', store.home.new, sectionRoute('new')) + coverageHTML + promo +
      homeRow('Хиты продаж', store.home.hits, sectionRoute('hits')) + brands +
      '<section class="home-categories"><div class="section-head"><h2>Каталог экипировки</h2><a class="section-link" href="?section=all"><span>Все товары</span></a></div><div class="equipment-index">' +
      [0,1].map(col => '<div>' + equipment.filter((_, i) => i % 2 === col).join('') + '</div>').join('') + '</div></section></div>';

    mountHomeBanner(main.querySelector('.hero'), { slides, catalogHref: catalogEntry });
    mountPromoBanners(main.querySelector('.home-promo'), { slides: slides.slice(1), storeUrl: base });
    main.querySelectorAll('[data-home-row]').forEach((node, index) => {
      mountProductCards(node, { ...homeRows[index], favorites: favoriteStore });
    });
  }

  function homeRow(title, ids, more) {
    homeRows.push({ cards: ids.map(id => cardModel(store.products[id])) });
    return '<section><div class="section-head"><h2>' + safe(title) + '</h2>' +
      (more ? '<a class="section-link" href="' + safe(more) + '"><span>Смотреть все</span></a>' : '') +
      '</div><div class="product-row" data-home-row></div></section>';
  }

  function page(title, crumbs, html) {
    const parent = crumbs.at(-2)?.[0];
    const context = parent && parent !== 'Каталог' ? title+' · '+parent : title;
    document.title = context + ' — GOODSPORTS.BY';
    document.querySelector('meta[name=description]').content = context + '. Категории и ассортимент GoodSports.by';
    main.innerHTML = '<div class="shell list-page"><nav class="breadcrumb" aria-label="Навигационная цепочка"><a href="./">Главная</a>' +
      crumbs.map(([label, url]) => icon('chevron-right') + (url ? '<a href="' + safe(url) + '">' + safe(label) + '</a>' :
        '<span' + (label === title ? ' aria-current="page"' : '') + '>' + safe(label) + '</span>')).join('') +
      '</nav><h1 class="page-title" tabindex="-1">' + safe(title) + '</h1>' + html + '</div>';
  }

  function idsFor(keys, audience, collection) {
    return catalogIds(store, keys, audience, collection);
  }

  const fitLabels = {men:'Мужской', women:'Женский', unisex:'Унисекс'};
  function fitFilter(ids, sameRow) {
    const labels = new Set(ids.map(id => adultFit(store.products[id])));
    if (labels.size < 2) {
      // Preserve the row when all models have the same audience. No empty tabs.
      const only = [...labels][0];
      if (sameRow && !mobile.matches && only) {
        const description = {unisex:'Все модели — унисекс', men:'Только мужские модели', women:'Только женские модели'};
        return '<div class="gs-single-fit">'+icon('grid')+description[only]+'</div>';
      }
      return '';
    }
    const options = [['','Все','grid'],['men','Мужское','male'],['women','Женское','female'],['unisex','Унисекс','unisex']];
    return '<div class="fit-filter" role="group" aria-label="Для кого">' +
      options.map(([key,label,glyph]) =>
        '<button type="button" aria-controls="product-list" data-fit="' + key + '">' +
        icon(glyph) + '<span>' + label + '</span><small aria-hidden="true"></small></button>'
      ).join('') + '</div>';
  }

  function listProducts(ids, showFit = false, sameRow = false) {
    if (!ids.length) return '';
    const brands = [...new Set(ids.map(sku => store.products[sku].brand).filter(Boolean))].sort();
    return (showFit ? fitFilter(ids, sameRow) : '') + '<div class="results-layout"><div class="list-actions"><span class="product-count" id="product-count" aria-live="polite"></span>' +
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
    const choices = [...main.querySelectorAll('[data-fit]')];
    let fit = choices.length ? query.get('fit') || '' : '';
    function saveFit() {
      if (fit) query.set('fit',fit);
      else query.delete('fit');
      const url = new URL(location.href);
      url.search = query.toString();
      history.replaceState(history.state, '', url);
    }
    let limit = displayLimit;
    const filters = !mobile.matches && main.querySelector('.gs-facets')
      ? initCatalogFilters({ main, products:ids.map(id=>store.products[id]), details, safe, brand, order, query,
          onChange: () => { limit = displayLimit; draw(); } })
      : null;
    choices.forEach(button => button.addEventListener('click', () => {
      fit = button.dataset.fit;
      saveFit();
      limit = displayLimit;
      draw();
    }));
    function draw() {
      const visibleIds = query.has('saved') ? ids.filter(favoriteStore.has) : ids;
      const pool = visibleIds.map(sku => store.products[sku]).filter(p => (!brand.value || brand.value === p.brand) && (!filters || filters.matches(p)));
      for (const button of choices) {
        const key = button.dataset.fit;
        const count = key ? pool.filter(p => matchesFit(p,key)).length : pool.length;
        button.disabled = !count;
        button.querySelector('small').textContent = count;
        button.title = count ? '' : 'Нет моделей в этой подборке';
        button.setAttribute('aria-description', button.title || 'Моделей: ' + count);
      }
      if (choices.length) {
        if (!choices.some(button => button.dataset.fit === fit && !button.disabled)) fit = '';
        if ((query.get('fit') || '') !== fit) saveFit();
        choices.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.fit === fit)));
      }
      const items = fit ? pool.filter(p => matchesFit(p,fit)) : pool;
      const catalogLink = main.querySelector('.assortment-link a');
      if (catalogLink) {
        const category = store.categories[query.get('category')];
        catalogLink.dataset.original ||= catalogLink.href;
        catalogLink.href = category?.variants?.[fit] || catalogLink.dataset.original;
      }
      if (order.value) items.sort((a,b) => {
        if (a.price === null) return b.price === null ? 0 : 1;
        if (b.price === null) return -1;
        return order.value === 'low' ? a.price - b.price : b.price - a.price;
      });
      filters?.update(items.length);
      const cards = items.slice(0,limit).map(product => {
        const card = cardModel(product);
        if (query.get('audience') === 'adults' || choices.length) card.fitLabel = fitLabels[adultFit(product)];
        return card;
      });
      mountProductCards(list, { cards, favorites: favoriteStore });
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
    page(group.title, [['Каталог', catalogEntry], [sectionName(tab, audience), sectionRoute(tab.id, audience)], [group.title, '']],
      chips(group.items, audience, tab.id) + (ids.length ? '<h2 class="list-heading">Подборка товаров</h2>' : '') +
      listProducts(ids) + (group.landing ? externalLink(store.categories[group.landing].url, 'Ассортимент на GOODS­PORTS.BY') : ''));
    bindList(ids);
  }

  // A direct link can omit the tree path. Prefer a neutral product department
  // over an age-specific one so the assortment does not change on reload.
  function listingPath(key, origin) {
    const sections = origin ? [origin] : tree.filter(s => !leafAudience(s)).sort((a,b) => Number(a.id==='sports') - Number(b.id==='sports'));
    for (const section of sections) {
      for (const group of section.groups) {
        const leaf = group.leaves.find(l => leafKey(l,store) === key);
        if (leaf && !group.collection) return {section, group, leaf};
      }
    }
  }

  function renderCategory(key, audience, from, approvedPath, desktop = false) {
    const cat = store.categories[key];
    const title = approvedPath?.leaf.name || categoryName(key);
    const trail = [['Каталог', catalogUrl]];
    if (currentSelection) trail.push([currentSelection.title,route({collection:selectionKey})]);
    else if (approvedPath) {
      trail.push([approvedPath.section.name, sectionHref(approvedPath.section)]);
      if (mobile.matches || !approvedPath.group.direct) trail.push([approvedPath.group.name, groupHref(approvedPath.group)]);
    }
    else if (browseSections.has(from)) trail.push([sectionName(browseSections.get(from), audience), sectionRoute(from, audience)]);
    if (!approvedPath && audience && trail.at(-1)?.[0] !== audiences[audience]) trail.push([audiences[audience], '']);
    trail.push([title, '']);
    const sole = query.get('sole');
    const hasSole = /^(FG|AG|TF|IN)$/.test(sole || '');
    const candidates = from === 'premium' ? premiumIds([key]) : idsFor([key], audience, selectionKey);
    const ids = hasSole ? candidates.filter(sku => {
      const model = store.products[sku];
      const type = details[sku]?.specs?.find(([name]) => name === 'Тип подошвы')?.[1];
      return new RegExp('\\b' + sole + '\\b', 'i').test(type || model.title);
    }) : candidates;
    if (!approvedPath && !currentSelection && snapshot.emptyCategories.includes(key)) {
      page(title, trail, '<p class="empty-state">Нет товаров в категории «' + safe(title) + '»</p>' +
        externalLink(cat.url, 'Открыть категорию на GoodSports.by'));
      return;
    }
    const nativeUrl = (approvedPath?.group.planned && approvedPath.leaf.url) || cat.variants?.[audience] || approvedPath?.leaf.url || cat.url;
    if (desktop && !currentSelection && !hasSole) {
      const origin = treeSections.get(from || audience);
      const path = approvedPath || listingPath(key,origin);
      const section = treeSections.get(path?.section.id) || origin;
      const canonical = section?.groups.find(g => g.name === path?.group.name &&
        g.leaves.some(l => leafKey(l,store) === key));
      const group = canonical || path?.group;
      const back = group && !group.direct ? groupHref(group) : section && sectionHref(section);
      const parent = group && !group.direct ? group.name : section?.name;
      const empty = '<div class="catalog-pending"><span>Пока нет моделей</span>' +
        (back ? '<a class="tree-all" href="'+safe(back)+'">'+safe(parent)+'</a>' : '') + '</div>';
      const sourceLink = nativeUrl && !cat.unverified ? '<div class="assortment-link">' +
        externalLink(nativeUrl, ids.length ? 'Весь ассортимент на GOODS­PORTS.BY' : 'Открыть категорию на GoodSports.by') + '</div>' : '';
      return renderCatalogPage(catalogPage, {section, group:group?.direct ? null : group,
        activeGroup:group?.id, leaf:{name:title}, items:ids, showFit:audience==='adults', empty, sourceLink});
    }
    if (!ids.length && !hasSole) {
      // A category belongs to the navigation even before any models are assigned.
      // Keep the scope of the selection when suggesting adjacent categories.
      const parent = currentSelection ? treeGroups.get(currentSelection.parent) : approvedPath;
      const block = currentSelection?.blocks.find(b => b.leaves.some(l => leafKey(l,store) === key));
      const group = block ? {...block,collectionBlock:selectionKey} : parent?.group;
      const peers = group?.leaves.filter(l => {
        const sibling = leafKey(l,store);
        return sibling && sibling !== key && idsFor([sibling],audience,selectionKey).length;
      }).slice(0,5) || [];
      const links = peers.map(l => leafMarkup(parent.section,group,
        block ? {...l,url:l.url || base+'/'+l.key} : l,store,safe,audience)).join('');
      const back = currentSelection ? route({collection:selectionKey}) : parent ? groupHref(parent.group) : catalogUrl;
      const label = currentSelection?.title || parent?.group.name || 'Каталог';
      const sourceLink = !currentSelection && nativeUrl && !cat.unverified ?
        '<div class="assortment-link">'+externalLink(nativeUrl,'Открыть категорию на GoodSports.by')+'</div>' : '';
      page(title,trail,'<div class="catalog-pending"><span>Пока нет моделей</span>'+
        '<a class="tree-all" href="'+safe(back)+'">'+safe(label)+'</a></div>'+
        (links ? '<h2 class="list-heading">Другие категории</h2><nav class="group-shortcuts full-options">'+links+'</nav>' : '')+sourceLink);
      return;
    }
    const selection = ids.length ? listProducts(ids, audience === 'adults') +
      (selectionKey==='basketball' ? '' : '<div class="assortment-link">' + externalLink(nativeUrl, 'Весь ассортимент на GOODS­PORTS.BY') + '</div>') :
      '<p class="empty-state">Нет моделей с выбранной подошвой</p>';
    const rootTab = tabs.find(tab => tab.landing === key);
    page(title, trail, (hasSole ? '<p class="page-description">Подошва ' + safe(sole) + ' · <a class="more-link" href="' +
      safe(categoryRoute(key, audience, from)) + '">Все варианты</a></p>' : '') + (rootTab ? '<div class="list-groups">' +
      rootTab.groups.map(group => groupHTML(group, audience, rootTab.id, true)).join('') + '</div>' : '') + selection);
    bindList(ids);
  }

  function groupKeys(g) {
    if (g.sizeData) return [];
    return g.leaves.flatMap(l => l.include || [l.key]).filter(Boolean)
      .map(key => leafKey({key}, store)).filter(Boolean);
  }

  function showDirectory() {
    const index = tree.map(section => '<section id="dir-'+section.id+'"><h2><a href="'+sectionHref(section)+'">'+
      (mobile.matches ? '<img src="media/guide/'+section.id+'.webp" width="56" height="56" alt="">' : menuThumbnail(section.id,56))+safe(section.name)+'</a></h2>'+
      '<div class="directory-groups">'+section.groups.map(g =>
        '<details open><summary>'+safe(g.name)+'</summary><div>'+g.leaves.map(l=>leafMarkup(section,g,l,store,safe)).join('')+
        '<a class="tree-all section-link" href="'+safe(groupDestination(g))+'"><span>'+safe(g.cta||'Смотреть все')+'</span></a></div></details>'
      ).join('')+'</div>'+teamLink(section)+'</section>').join('');
    const title = mobile.matches ? 'Каталог' : 'Полная карта каталога';
    page(title, mobile.matches ? [[title,'']] : [['Каталог',catalogUrl],[title,'']],'<nav class="directory-toc" aria-label="Перейти к разделу">'+tree.map(s=>
      '<a href="#dir-'+s.id+'">'+safe(s.name)+'</a>').join('')+'</nav><div class="full-directory">'+index+'</div>');
  }

  function renderSelection(slug) {
    const crumbs = [['Каталог',catalogUrl]];
    if (slug==='size-guides') {
      const section=treeSections.get('shoes');
      const guides=document.querySelector('.utility-menu').innerHTML;
      page('Таблицы размеров',[...crumbs,[section.name,sectionHref(section)],['Подбор по размеру','?catalog-group=shoes-sizes'],['Таблицы размеров','']],
        '<nav class="size-guides">'+guides+'</nav>');
      return;
    }
    const selection=selections[slug];
    const {section,group}=treeGroups.get(selection.parent);
    const custom=slug==='kelme-custom';
    const team=slug==='team'||slug==='kids-team';
    const kids=section.id==='kids';
    const customKey='futbolnaia-forma-kelme-custom';
    const audience=kids?'kids':team?'adults':'';
    const title=selection.title;
    crumbs.push([section.name,sectionHref(section)]);
    if (!team && group.collection!==slug) crumbs.push([group.name,groupHref(group)]);
    crumbs.push([title,'']);
    const blocks=selection.blocks.map(block=>({...block,collectionBlock:slug,
      leaves:block.leaves.map(l=>({...l,url:l.url||base+'/'+l.key}))}));
    const links=blocks.map(g=>'<section><h2>'+safe(g.name)+'</h2>'+g.leaves.map(l=>leafMarkup(section,g,l,store,safe)).join('')+'</section>').join('');
    let body=links?'<div class="collection-links">'+links+'</div>':'';
    const keys=blocks.flatMap(groupKeys);
    if (custom) keys.push(customKey,customKey+'/kids');
    if (custom||team) {
      const description=custom?'Выберите цвет формы для команды. Размеры и условия заказа можно уточнить на странице модели в магазине.':
        'Подберите форму и узнайте, как нанести номера, фамилии и эмблему команды.';
      const buttons=custom?'<a class="store-link" href="'+base+'/'+customKey+'">Все модели KELME Custom</a>':
        '<a class="store-link" href="?collection=kelme-custom">Форма KELME Custom</a>';
      body='<div class="kit-intro"><div><p>'+description+'</p><div>'+buttons+
        '<a class="tree-all" href="'+base+'/nanesenie">Нанесение</a>'+
        '<a class="tree-all" href="'+base+'/contacts">Связаться с магазином</a></div></div>'+
        (custom?'<div class="kit-photos">'+[0,1,2].map(n=> {
          const product=store.products[store.categories[customKey].products[n]];
          return '<img src="'+safe(product.image)+'" alt="">';
        }).join('')+'</div>':'<img src="media/campaign-teams.webp" alt="">')+'</div>'+body;
    }
    const ids=idsFor(keys,audience,slug);
    page(title,crumbs,body+(ids.length?'<h2 class="list-heading">Подборка товаров</h2>'+listProducts(ids):''));
    bindList(ids);
  }

  const catalogPage = {query, main, store, safe, icon, groupKeys, idsFor, listProducts, bindList};
  function responsivePage(desktopView, phoneView) {
    const render = () => {
      const list = main.querySelector('#product-list');
      if (list) unmountProductCards(list);
      if (mobile.matches) phoneView();
      else desktopView();
    };
    mobile.addEventListener('change', render);
    render();
  }

  function renderDepartment(section, audience, phoneView) {
    return responsivePage(
      () => renderCatalogPage(catalogPage, {section, audience}),
      phoneView || (() => renderPlanned(section,undefined,audience))
    );
  }

  function renderPlanned(section,group,audience) {
    const groups=group?[group]:section.groups;
    const ids=idsFor(groups.flatMap(groupKeys),audience||leafAudience(section));
    const crumbs=[['Каталог',catalogUrl],[section.name,group?sectionHref(section,audience):'']];
    if (group) crumbs.push([group.name,'']);
    const links=g=>g.leaves.map(l=>leafMarkup(section,g,l,store,safe,audience)).join('');
    const cards=groups.map(g=>{
      const action=g.switch?sectionHref(treeSections.get(g.switch)):groupDestination(g);
      const label=g.cta || (g.switch?'Все аксессуары':'Смотреть все');
      return '<section class="tree-landing-group"><h2><a href="'+safe(action)+'">'+safe(g.name)+'</a></h2>'+
        (g.direct?'':'<div class="tree-landing-leaves">'+links(g)+'</div>')+
        '<a class="tree-all section-link" href="'+safe(action)+'"><span>'+safe(label)+'</span></a></section>';
    });
    let content=group?'<nav class="group-shortcuts full-options" aria-label="Категории">'+links(group)+'</nav>':
      '<div class="tree-landing-grid revised-landing">'+cards.join('')+'</div>';
    const extras=[];
    if(!group && section.team) extras.push(teamLink(section));
    if(!group && section.url) extras.push('<a class="tree-all" href="'+safe(section.url)+'">Весь ассортимент на GoodSports.by</a>');
    if(group?.switch) extras.push('<a class="tree-all section-link" href="?catalog-section=accessories"><span>Все аксессуары</span></a>');
    if(section.id==='inventory' && (!group || group.cross)) extras.push('<a class="tree-all section-link" href="?catalog-section=balls"><span>Все мячи</span></a>');
    if(extras.length) content='<div class="catalog-extras">'+extras.join('')+'</div>'+content;
    page(group?.name||section.name,crumbs,content+
      (ids.length?'<h2 class="list-heading">Подборка товаров</h2>'+listProducts(ids, group && section.id === 'adults' && !audience):''));
    bindList(ids);
  }

  function renderTreeLanding(section, group, selectedAudience = '') {
    const audience = section.id === 'adults' && ['women','men'].includes(selectedAudience) ? selectedAudience : '';
    if (group?.sizeData) {
      const { categoriesBySize, filterIds, filterPaths } = group.sizeData;
      const size = selectedSize;
      const all = groupHref(group, audience);
      const keys = size ? categoriesBySize[size] : [...new Set(group.leaves.flatMap(l => categoriesBySize[l.size]))];
      const ids = idsFor(keys, audience).filter(sku => !isJunior(store.products[sku], '')).filter(sku => details[sku]?.sizes?.some(
        option => option.available && group.leaves.some(l => l.size===option.label && (!size || l.size===size))
      ));
      const filters = '<nav class="size-links" aria-label="Размер">' + [null,...group.leaves].map(l=>
        '<a href="'+safe(all+(l?'&size='+l.size:''))+'"'+(size===l?.size?' aria-current="page"':'')+'>'+(l?.name||'Все')+'</a>').join('') + '</nav>';
      const sourceLinks = size ? '<details class="size-source"'+(keys.length <= 3 || !ids.length ? ' open' : '')+'>' +
        '<summary>Все категории ' + size + ' на GoodSports.by</summary><div>' +
        keys.map(key => '<a href="' + safe(base + (filterPaths?.[key] || '/' + key + '/filter?') + 'sizes=' + filterIds[size]) + '">' +
          safe(categoryName(key)) + '</a>').join('') +
        '</div><p>Для некоторых моделей магазин принимает заявки. Наличие уточняйте в карточке товара.</p></details>' : '';
      page(group.name, [['Каталог',mobile.matches?'?menu='+section.id:catalogUrl],[section.name,sectionHref(section,audience)],[group.name,'']],
        filters + sourceLinks + listProducts(ids, section.id === 'adults' && !audience));
      bindList(ids);
      return;
    }
    if (group?.collection) return renderSelection(group.collection);
    if (!group) return renderDepartment(section,audience);
    if (group.direct) return renderPlanned(section,group,audience);
    // Keep numeric quick-menu bookmarks and their leaf indices intact. When a
    // matching department exists, use its current assortment on desktop.
    const planned = treeSections.get(section.id)?.groups.find(g => g.name === group.name);
    const desktopGroup = group.planned ? group : planned || group;
    return responsivePage(
      () => renderCatalogPage(catalogPage, {section, group:desktopGroup, audience}),
      () => group.planned ? renderPlanned(section,group,audience) : renderQuickGroup(section,group,audience)
    );
  }

  function renderQuickGroup(section, group, audience) {
    const keys = group.leaves.filter(l => l.url).map(l => leafKey(l,store)).filter(Boolean);
    const ids = idsFor(keys, audience || leafAudience(section));
    const crumbs = [['Каталог', '?menu=all'], [section.name, sectionHref(section, audience)], [group.name,'']];
    const links = group.leaves.map(l => leafMarkup(section, group, l, store, safe, audience));
    const menu = '<nav class="group-shortcuts" aria-label="Категории">' + links.slice(0,5).join('') +
        (links.length > 5 ? '<span id="extra-categories" hidden>' + links.slice(5).join('') +
          '</span><button type="button" aria-controls="extra-categories" aria-expanded="false">Ещё ' + (links.length-5) + '</button>' : '') + '</nav>';
    page(group.name,crumbs,menu + listProducts(ids, section.id === 'adults' && !audience) +
      '<a class="tree-map-link" href="'+mapUrl+'">Полная карта каталога</a>');
    const extra = main.querySelector('#extra-categories');
    if (extra) {
      const toggle = extra.nextElementSibling;
      const label = toggle.textContent;
      toggle.addEventListener('click', () => {
        extra.hidden = !extra.hidden;
        toggle.setAttribute('aria-expanded',String(!extra.hidden));
        toggle.textContent = extra.hidden ? label : 'Свернуть';
        if (!extra.hidden) extra.querySelector('a')?.focus({preventScroll:true});
      });
    }
    bindList(ids);
  }

  function renderSports() {
    const title = 'Виды спорта';
    const tiles = sports.map(sport => '<a class="sport-tile" data-tone="' + sport.tone + '" href="' +
      safe(groupRoute(sport.id)) + '"><span class="sport-tile-text"><strong>' + safe(sport.title) +
      '</strong><span>' + safe(sport.detail) + '</span></span><img src="' + safe(sport.image) +
      '" alt="" width="270" height="270" decoding="async" loading="lazy"></a>').join('');
    page(title, [['Каталог', catalogEntry], [title, '']], '<div class="sport-grid">' + tiles + '</div>');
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

  function renderAllProducts(section) {
    const products = section ? idsFor(section.groups.flatMap(groupKeys),leafAudience(section)) :
      [...new Set([...store.home.new, ...store.home.hits, ...Object.keys(store.products)])];
    const url = section ? section.url : base+'/products';
    const sourceLink = url ? externalLink(url,'Смотреть товары на GoodSports.by') : '';
    renderCatalogPage(catalogPage, {section, products, sourceLink});
  }

  function renderSection(id, audience) {
    if (id === 'sports') return renderSports();
    if (id === 'brands') return renderBrands();
    const selected = browseSections.get(id);
    const collection = id === 'new' || id === 'hits';
    const title = selected ? sectionName(selected, audience) : id === 'new' ? 'Новинки' : id === 'hits' ? 'Хиты продаж' : 'Каталог';
    const keys = selected?.groups.flatMap(group => group.items) || [];
    const ids = id === 'premium' ? premiumIds(keys) : selected ? idsFor(keys, audience) :
      collection ? (id === 'new' ? arrivals : store.home[id]) : [...new Set([...store.home.new, ...store.home.hits, ...Object.keys(store.products)])];
    const menu = selected ? '<div class="list-groups">' +
      selected.groups.map(group => groupHTML(group, audience, selected.id, true)).join('') + '</div>' :
      collection ? '' : '<nav class="department-index" aria-label="Разделы каталога">' + tree.map(tab => '<a href="' +
        safe(sectionHref(tab)) + '"><img src="media/guide/' + tab.id + '.webp" width="72" height="72" loading="lazy" alt=""><span>' + safe(tab.name) + '</span></a>').join('') + '</nav>';
    const description = id === 'premium' ? '<p class="page-description">Подборка моделей из верхнего ценового сегмента каталога.</p>' : '';
    page(title, [[title, '']], description + menu + (collection ? '' : '<h2 class="list-heading">Подборка товаров</h2>') + listProducts(ids) +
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
    const categoryKeys = Object.keys(store.categories).filter(key => key !== 'nakolenniki' && matches([categoryName(key), searchAliases[key]].join(' ')));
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
      '<div class="empty-state"><strong>Список пока пуст</strong><p>Нажмите на сердце рядом с товаром, чтобы сохранить его здесь.</p><a class="store-link" href="'+catalogEntry+'">Открыть каталог</a></div>');
    bindList(ids);
  }

  iconsIn(document);
  applySportTitles(store.products, query.get('category'), query.get('catalog-group') || query.get('collection'));
  mountBasket(store.products, details, priceFor);
  const closeBrowse = initCatalogNavigation({ store, safe, icon, header, dialog, mobile, query });
  initMobileHeader(header, dialog, mobile);
  initHeaderVariant(header, mobile, query.has('templates') && !query.has('product'), closeBrowse);
  const audience = cleanAudience(query.get('audience'));
  const category = query.get('category');
  const section = query.get('section');
  const group = groupById.get(query.get('group'));
  const searchText = query.get('q')?.trim();
  if (query.has('product')) renderProduct(query.get('product'));
  else if (query.has('templates') && !category) {
    renderCatalogPage(catalogPage);
  }
  else if (query.get('catalog') === 'map' || (query.has('catalog') && location.hash.startsWith('#dir-'))) showDirectory();
  else if (query.has('catalog')) responsivePage(() => renderCatalogPage(catalogPage, {}), showDirectory);
  else if (query.has('collection') && (currentSelection || selectionKey==='size-guides')) renderSelection(selectionKey);
  else if (searchText) renderSearch(searchText);
  else if (query.has('saved')) renderSaved();
  else if (departmentByLanding.has(category) && !query.has('catalog-path') && !currentSelection) {
    renderDepartment(treeSections.get(departmentByLanding.get(category)), '', () => renderCategory(category,audience,query.get('from')));
  }
  else if (category && Object.hasOwn(store.categories, category)) {
    const path = findPath(query.get('catalog-path'));
    const approved = path && leafKey(path.leaf, store) === category && path.leaf.url
      ? path : upcomingPaths.get(category);
    const origin = approved?.section || treeSections.get(query.get('from'));
    const show = desktop => renderCategory(category, audience || (origin && leafAudience(origin)), query.get('from'), approved, desktop);
    if (query.has('templates')) show(true);
    else responsivePage(() => show(true), () => show(false));
  }
  else if (treeGroups.has(query.get('catalog-group'))) { const entry = treeGroups.get(query.get('catalog-group')); renderTreeLanding(entry.section, entry.group, audience); }
  else if (treeSections.has(query.get('catalog-section'))) renderTreeLanding(treeSections.get(query.get('catalog-section')), undefined, audience);
  else if (group && treeGroups.has(group.group.id) && !['women','men'].includes(audience)) { const entry = treeGroups.get(group.group.id); renderTreeLanding(entry.section, entry.group); }
  else if (group) renderGroup(group.group, group.tab, audience || group.tab.audience);
  else if (query.has('brand')) renderBrands(query.get('brand'));
  else if (section === 'all') responsivePage(
    () => renderAllProducts(treeSections.get(query.get('from'))),
    () => renderSection('all',audience)
  );
  else if (treeSections.has(section) && !['women','men'].includes(audience)) renderTreeLanding(treeSections.get(section));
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
  else if (category || group || section || query.has('templates') || query.has('catalog') || query.has('collection') || query.has('brand') || query.has('catalog-group') || query.has('catalog-section')) mobileCatalogTrigger.setAttribute('aria-current', 'true');

}
