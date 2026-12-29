import {tree, treeSections, portraitSections, catalogUrl, mapUrl, sectionHref, groupDestination, leafAudience, leafMarkup} from './catalog-navigation';
import './catalog-templates.css';
import './catalog-filters.css';

// Cached, web-sized covers from the feed. Keep product data and filtering live.
const apparelCovers = [
  '3771200-003','7461TL2049-929','7361WT1101-416','8261CK1013-000',
  'FN4051001-000','7651DK2327-000','7461WT1143-000','FN4262003-000',
  '8361TT1018-000','6117TL2004-401','6626NY2007-M13','FN4051002-021'
];

// Each row of three images is packed in reading order. Shared artwork is
// indexed by the exact category IDs (e.g. combat shoes vs. combat sports).
const sheets = {
  garments: [
    'clothing adults-apparel', 'adults-form kids-form', 'adults-outerwear kids-outerwear clothing-outerwear',
    'kids-apparel clothing-tops', 'clothing-form kids-classes', 'clothing-bottoms'
  ],
  gear: [
    'shoes adults-shoes shoes-football sports-football','accessories adults-accessories','inventory inventory-coordination',
    'balls balls-team','fitness','outdoor',
    'recovery recovery-massage','kids-shoes shoes-running sports-running','accessories-bags kids-accessories'
  ],
  'sports-equipment': [
    'sports-basketball','sports-volleyball','sports-handball',
    'sports-badminton inventory-games','sports-tennis','sports-padel',
    'sports-table-tennis','sports-combat','sports-other clothing-swim accessories-sports'
  ],
  accessories: [
    'shoes-court','shoes-everyday','shoes-combat',
    'shoes-gymnastics','accessories-textile clothing-underwear','accessories-protection',
    'accessories-seasonal','accessories-training inventory-venue','accessories-electronics'
  ],
  training: [
    'inventory-team','inventory-referees','inventory-gym',
    'balls-accessories','balls-children','balls-fitness',
    'fitness-cardio','fitness-strength','fitness-weights'
  ],
  fitness: [
    'fitness-functional','fitness-yoga','outdoor-ride',
    'outdoor-walking','outdoor-water','recovery-tables',
    'recovery-rehab','accessories-care','clothing-sets'
  ],
};
const artwork = new Map();
for (const [file, slots] of Object.entries(sheets)) {
  const rows = slots.length / 3;
  slots.forEach((ids,i)=>{
    const x = i%3 * 50;
    const y = Math.floor(i/3)*100/(rows-1);
    const style = 'background-image:url(media/templates/'+file+'.webp);background-size:300% '+rows*100+'%;background-position:'+x+'% '+y+'%';
    for (const id of ids.split(' ')) artwork.set(id,style);
  });
}
function guideArt(id) {
  const style = artwork.get(id);
  return style ? '<span aria-hidden="true" class="gs-art" style="'+style+'"></span>' : '';
}

// Use only the merchandising tree. Numeric bookmarks from the quick strip are independent.
export function renderCatalogPage({query, main, store, safe, icon, groupKeys, idsFor, listProducts, bindList}, entry) {
  const preview = query.has('templates');
  const current = entry?.leaf;
  const audience = entry?.audience || '';
  const groupId = preview && query.get('catalog-group');
  const section = preview && !entry ? tree.find(s=>s.groups.some(g=>g.id === groupId)) || treeSections.get(query.get('catalog-section')) : entry.section;
  const group = preview && !entry ? section?.groups.find(g=>g.id === groupId) : entry.group;
  const products = entry?.products;
  const title = current?.name || (products ? 'Все товары' : group?.name || section?.name || 'Каталог');
  const mode = query.get('templates') === 'clean' ? 'clean' : '1';
  const root = preview ? '?templates=' + mode : catalogUrl;
  const sectionURL = s => preview ? root + '&catalog-section=' + encodeURIComponent(s.id) : sectionHref(s, s === section ? audience : '');
  const groupURL = g => !preview || g.direct || g.collection || g.sizeData ? groupDestination(g) :
    root + '&catalog-group=' + encodeURIComponent(g.id);
  const link = (href,label,cls='') => '<a class="'+cls+'" href="'+safe(href)+'">'+safe(label)+'</a>';
  const allLink = (href,label) => '<a class="gs-all section-link" href="'+safe(href)+'"><span>'+safe(label)+'</span></a>';
  const leaf = l => leafMarkup(section,group,l,store,safe,audience);
  if (preview) {
    mountPreview({mode, root, sectionURL, groupURL, section, group, title, safe, icon,
      leafURL: current && location.search});
  } else {
    const context = (group || products) && section ? title+' · '+section.name : title;
    document.title = context + ' — GOODSPORTS.BY';
    document.querySelector('meta[name=description]').content = context + '. Категории и ассортимент GoodSports.by';
  }

  function catalog() {
    return '<nav class="gs-sections" aria-label="Разделы каталога">'+tree.map(s=>{
      const portrait = portraitSections.has(s.id);
      const columns = s.id === 'sports' ? ' style="--group-rows:'+Math.ceil(s.groups.length/2)+'"' : '';
      const art = portrait ? '<img src="media/templates/studio/'+s.id+'.webp" width="960" height="'+(s.id==='sports'?797:960)+'" alt="">' : guideArt(s.id);
      return '<section class="gs-section '+(portrait?'gs-lead gs-'+s.id:'')+'">'+
        '<h2><a href="'+safe(sectionURL(s))+'">'+art+'<span>'+safe(s.name)+'</span></a></h2>'+
        '<div'+columns+'>'+s.groups.map(g=>link(groupURL(g),g.name)).join('')+'</div>'+
        allLink(sectionURL(s),'Весь раздел')+'</section>';
    }).join('')+'</nav>';
  }

  function department() {
    const blocks = section.groups.map(g=>{
      const featured = g.leaves.filter(l=>l.featured);
      const links = (featured.length ? featured : g.leaves).slice(0,4);
      const art = g.sizeData ? '<b aria-hidden="true">'+safe(g.leaves[0].name)+'+</b>' :
        guideArt(g.id);
      return '<section'+(art?'':' class="gs-text"')+'><h2><a href="'+safe(groupURL(g))+'">'+art+'<span>'+safe(g.name)+'</span></a></h2>'+
        '<div>'+(g.direct ? '' : links.map(l=>leafMarkup(section,g,l,store,safe)).join(''))+'</div>'+
        allLink(groupURL(g),g.cta || 'Смотреть все')+'</section>';
    }).join('');
    const team = section.team ? '<a href="?collection='+(section.id==='kids'?'kids-team':'team')+'" class="gs-team"><img src="media/campaign-teams.webp" alt=""><span>'+safe(section.team)+icon('chevron-right')+'</span></a>' : '';
    const balls = section.id==='inventory' ? allLink(sectionURL(treeSections.get('balls')),'Все мячи') : '';
    return '<div class="gs-groups">'+blocks+'</div>'+team+balls;
  }

  function assortment(ids) {
    const links = group ? group.leaves.map(leaf) : section ?
      section.groups.map(g=>link(groupURL(g),g.name,'tree-leaf')) :
      tree.map(s=>link(sectionURL(s),s.name,'tree-leaf'));
    const others = group?.switch ? allLink(sectionURL(treeSections.get(group.switch)), 'Все аксессуары') :
      group?.cross ? allLink(sectionURL(treeSections.get('balls')), 'Все мячи') : '';
    const rest = links.slice(8);
    const toggle = rest.length ? '<div id="gs-extra-types" hidden>'+rest.join('')+'</div>'+
      '<button class="gs-toggle" type="button" aria-expanded="false" aria-controls="gs-extra-types">'+
      '<span>Ещё '+rest.length+'</span><span>Свернуть</span>'+icon('chevron-down')+'</button>' : '';
    const nav = '<aside class="gs-types"><nav aria-label="'+(section?'Подкатегории':'Разделы каталога')+'"><h2>'+(section?'Категории':'Разделы')+'</h2>'+
      links.slice(0,8).join('')+toggle+others+'</nav><div class="gs-facets"></div></aside>';
    return '<div class="gs-assortment">'+nav+'<div class="gs-items">'+
      (ids.length ? listProducts(ids,entry?.showFit ?? section?.id==='adults',true) :
        entry?.empty || '<p class="catalog-pending">Пока нет моделей</p>')+
      (entry?.sourceLink || '')+'</div></div>';
  }

  let ids = entry?.items || products || (group ? idsFor(groupKeys(group),audience || leafAudience(section),group.collection) : []);
  if (!current && group?.id === 'adults-apparel') {
    const featured = apparelCovers.filter(sku=>ids.includes(sku));
    for (const sku of featured) {
      const item = store.products[sku];
      if (!item.image.startsWith('media/')) {
        store.products[sku] = {...item, image:'media/catalog/'+sku+'.webp'};
      }
    }
    ids = [...new Set([...featured,...ids])];
  }
  const trail = [link('./','Главная')];
  if(section || products || current) trail.push(link(root,'Каталог'));
  if(section && (group || products || current)) trail.push(link(sectionURL(section),section.name));
  if(current && group) trail.push(link(groupURL(group),group.name));
  trail.push('<span aria-current="page">'+safe(title)+'</span>');
  const headingLink = products || current ? '' : !section ? allLink(mapUrl,'Полная карта каталога') :
    !preview && !group ? allLink('?section=all&from='+section.id,'Все товары раздела') : '';
  main.innerHTML = '<div class="shell gs-canvas"><nav class="breadcrumb" aria-label="Навигационная цепочка">'+trail.join(icon('chevron-right'))+'</nav>'+
    '<div class="gs-heading"><h1>'+safe(title)+'</h1>'+headingLink+'</div>'+
    (group || products || current ? assortment(ids) : section ? department() : catalog())+'</div>';
  if (preview && !matchMedia('(max-width:760px)').matches) {
    for (const a of main.querySelectorAll('a.tree-leaf[href^="?category="]')) {
      a.setAttribute('href', a.getAttribute('href') + '&templates=' + mode);
    }
  }
  const toggle = main.querySelector('.gs-toggle');
  toggle?.addEventListener('click', event => {
    const extra = main.querySelector('#gs-extra-types');
    extra.hidden = !extra.hidden;
    toggle.setAttribute('aria-expanded', String(!extra.hidden));
    // Keyboard users should reach the first revealed link before the collapse action.
    if (!extra.hidden && !event.detail) extra.querySelector('a')?.focus();
    if (extra.hidden && toggle.getBoundingClientRect().top < 70) {
      toggle.scrollIntoView({block:'center', behavior:'instant'});
    }
  });
  if (current) {
    const active = [...main.querySelectorAll('.gs-types a.tree-leaf')].find(a => {
      const params = new URL(a.href).searchParams;
      return group ? params.get('category') === query.get('category') : params.get('catalog-group') === entry.activeGroup;
    });
    if (active) {
      active.setAttribute('aria-current','page');
      if (active.closest('#gs-extra-types')) {
        main.querySelector('#gs-extra-types').hidden = false;
        toggle.setAttribute('aria-expanded','true');
        const sidebar = active.closest('.gs-types');
        if (active.offsetTop + active.offsetHeight > sidebar.clientHeight) {
          sidebar.scrollTop = active.offsetTop - sidebar.clientHeight / 2;
        }
      }
    }
  }
  if(ids.length) bindList(ids,products || current ? 32 : 12);
  const sidebar = main.querySelector('.gs-types');
  if (sidebar) {
    // Recalculate only on size changes, including opening or closing a filter.
    const observer = new ResizeObserver(([entry]) => {
      sidebar.style.setProperty('--sidebar-height', entry.borderBoxSize[0].blockSize + 'px');
    });
    observer.observe(sidebar, {box:'border-box'});
  }
}

function mountPreview({mode, root, sectionURL, groupURL, section, group, title, safe, icon, leafURL}) {
  const level = group ? 2 : section ? 1 : 0;
  const chosen = section || treeSections.get('adults');
  const sample = group || chosen.groups.find(g=>g.id==='adults-apparel') || chosen.groups.find(g=>!g.direct && !g.collection);
  const current = leafURL || (group ? groupURL(group) : section ? sectionURL(section) : root);

  document.title = title + ' · Шаблоны каталога — GOODSPORTS';
  document.body.classList.add('gs-preview');
  const header = document.querySelector('#header');
  if (mode !== 'clean') {
    const pages = [[root,'Каталог'],[sectionURL(chosen),'Раздел'],[groupURL(sample),'Категория']];
    header.insertAdjacentHTML('beforebegin','<nav class="gs-review" aria-label="Шаблоны страниц"><div class="shell"><strong>Шаблоны</strong>'+
      pages.map(([url,name],i)=>'<a href="'+safe(url)+'"'+(level===i?' aria-current="page"':'')+'><small>0'+(i+1)+'</small>'+name+'</a>').join('')+
      '<a class="gs-clean" href="'+safe(current.replace('templates=1','templates=clean'))+'" aria-label="Открыть без панели" title="Открыть без панели"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg><span>Без панели</span></a>'+
      '<a href="./" aria-label="Вернуться на главную">'+icon('close')+'</a></div></nav>');
  }
  document.querySelector('.site-footer').innerHTML = '<p><a aria-label="Вернуть панель шаблонов" href="'+safe(current.replace('templates=clean','templates=1'))+'">©</a> 2026 <b>ЗАО ТГТ, УНП 191760042.</b> Зарегистрирован в Республике Беларусь в Торговом реестре 28.11.2025. Регистрационный номер: 762643</p>'+
    '<details><summary>Электронное обращение</summary><p>Форма доступна внизу страницы <a href="https://goodsports.by/">GoodSports.by</a> по ссылке «Электронное обращение».</p></details>';
}
