import {tree, treeSections, groupDestination, leafAudience, leafMarkup} from './catalog-navigation';
import './catalog-templates.css';

// Cached, web-sized covers from the feed. Keep product data and filtering live.
const apparelCovers = [
  '3771200-003','7461TL2049-929','7361WT1101-416','8261CK1013-000',
  'FN4051001-000','7651DK2327-000','7461WT1143-000','FN4262003-000',
  '8361TT1018-000','6117TL2004-401','6626NY2007-M13','FN4051002-021'
];
const portraits = {adults:'1dac086c1f2a52', kids:'bc942e2bbb49e0', sports:'fed9f9bd82c08f'};
const artwork = {
  form:'kids', apparel:'clothing', outerwear:'adults', shoes:'shoes', accessories:'accessories',
  classes:'sports', football:'shoes', basketball:'balls', tennis:'sports', tops:'clothing',
  bags:'accessories', running:'shoes', team:'balls', swim:'browse-swimming', cycling:'browse-cycling',
  'table-tennis':'browse-tennis', combat:'browse-boxing', camping:'outdoor', yoga:'browse-gymnastics',
};

function guideArt(section, group) {
  const key = artwork[group.id.slice(section.id.length + 1)];
  if (!key) return '';
  return 'media/' + (key.startsWith('browse-') ? '' : 'guide/') + key + '.webp';
}

// Use only the merchandising tree. Numeric bookmarks from the quick strip are independent.
export function renderTemplates({query, main, store, safe, icon, groupKeys, idsFor, listProducts, bindList}) {
  const groupId = query.get('catalog-group');
  const section = tree.find(s=>s.groups.some(g=>g.id === groupId)) || treeSections.get(query.get('catalog-section'));
  const group = section?.groups.find(g=>g.id === groupId);
  const title = group?.name || section?.name || 'Каталог';
  const level = group ? 2 : section ? 1 : 0;
  const mode = query.get('templates') === 'clean' ? 'clean' : '1';
  const root = '?templates=' + mode;
  const sectionURL = s => root + '&catalog-section=' + encodeURIComponent(s.id);
  const groupURL = g => g.direct || g.collection || g.sizeData ? groupDestination(g) :
    root + '&catalog-group=' + encodeURIComponent(g.id);
  const link = (href,label,cls='') => '<a class="'+cls+'" href="'+safe(href)+'">'+safe(label)+'</a>';
  const leaf = l => leafMarkup(section,group,l,store,safe);
  const chosen = section || treeSections.get('adults');
  const sample = group || chosen.groups.find(g=>g.id==='adults-apparel') || chosen.groups.find(g=>!g.direct && !g.collection);
  const current = group ? groupURL(group) : section ? sectionURL(section) : root;

  document.title = title + ' · Шаблоны каталога — GOODSPORTS';
  document.body.classList.add('gs-preview');
  const header = document.querySelector('#header');
  header.querySelector('.brand-home').innerHTML = '<picture><source media="(min-width:992px)" srcset="media/logo.svg"><img src="media/mobileLogo.svg" alt="GoodSports"></picture>';
  header.querySelector('#site-query').placeholder = matchMedia('(max-width:991px)').matches ? 'Поиск' : 'Найти товары';
  if (mode !== 'clean') {
    const pages = [[root,'Каталог'],[sectionURL(chosen),'Раздел'],[groupURL(sample),'Категория']];
    header.insertAdjacentHTML('beforebegin','<nav class="gs-review" aria-label="Шаблоны страниц"><div class="shell"><strong>Шаблоны</strong>'+
      pages.map(([url,name],i)=>'<a href="'+safe(url)+'"'+(level===i?' aria-current="page"':'')+'><small>0'+(i+1)+'</small>'+name+'</a>').join('')+
      '<a class="gs-clean" href="'+safe(current.replace('templates=1','templates=clean'))+'" aria-label="Открыть без панели" title="Открыть без панели"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg><span>Без панели</span></a>'+
      '<a href="./" aria-label="Вернуться на главную">'+icon('close')+'</a></div></nav>');
  }
  document.querySelector('.site-footer').innerHTML = '<p><a aria-label="Вернуть панель шаблонов" href="'+safe(current.replace('templates=clean','templates=1'))+'">©</a> 2026 <b>ЗАО ТГТ, УНП 191760042.</b> Зарегистрирован в Республике Беларусь в Торговом реестре 28.11.2025. Регистрационный номер: 762643</p>'+
    '<details><summary>Электронное обращение</summary><p>Форма доступна внизу страницы <a href="https://goodsports.by/">GoodSports.by</a> по ссылке «Электронное обращение».</p></details>';

  function catalog() {
    return '<nav class="gs-sections" aria-label="Разделы каталога">'+tree.map(s=>{
      const portrait = portraits[s.id];
      const art = 'media/'+(portrait || 'guide/'+s.id)+'.webp';
      return '<section class="gs-section '+(portrait?'gs-lead gs-'+s.id:'')+'">'+
        '<h2><a href="'+safe(sectionURL(s))+'"><img src="'+art+'" alt=""><span>'+safe(s.name)+'</span></a></h2>'+
        '<div>'+s.groups.slice(0,3).map(g=>link(groupURL(g),g.name)).join('')+'</div>'+
        link(sectionURL(s),'Весь раздел','gs-all')+'</section>';
    }).join('')+'</nav>';
  }

  function department() {
    const blocks = section.groups.map(g=>{
      const featured = g.leaves.filter(l=>l.featured);
      const links = (featured.length ? featured : g.leaves).slice(0,4);
      const src = guideArt(section,g);
      const art = g.sizeData ? '<b aria-hidden="true">'+safe(g.leaves[0].name)+'+</b>' :
        src ? '<img alt="" src="'+src+'">' : '';
      return '<section'+(art?'':' class="gs-text"')+'><h2><a href="'+safe(groupURL(g))+'">'+art+'<span>'+safe(g.name)+'</span></a></h2>'+
        '<div>'+(g.direct ? '' : links.map(l=>leafMarkup(section,g,l,store,safe)).join(''))+'</div>'+
        link(groupURL(g),g.cta || 'Смотреть все','gs-all')+'</section>';
    }).join('');
    const team = section.team ? '<a href="?collection='+(section.id==='kids'?'kids-team':'team')+'" class="gs-team"><img src="media/campaign-teams.webp" alt=""><span>'+safe(section.team)+icon('chevron-right')+'</span></a>' : '';
    const balls = section.id==='inventory' ? link(sectionURL(treeSections.get('balls')),'Все мячи','gs-all') : '';
    return '<div class="gs-groups">'+blocks+'</div>'+team+balls;
  }

  function assortment(ids) {
    const links = group.leaves.map(leaf);
    const others = group.switch ? link(sectionURL(treeSections.get(group.switch)), 'Все аксессуары', 'gs-all') :
      group.cross ? link(sectionURL(treeSections.get('balls')), 'Все мячи', 'gs-all') : '';
    const nav = '<nav class="gs-types" aria-label="Подкатегории"><h2>Категории</h2>'+links.slice(0,8).join('')+
      (links.length>8 ? '<details><summary><span>Ещё '+(links.length-8)+'</span><span>Свернуть</span>'+icon('chevron-down')+'</summary>'+links.slice(8).join('')+'</details>' : '')+others+'</nav>';
    return '<div class="gs-assortment">'+nav+'<div class="gs-items">'+
      (ids.length ? listProducts(ids,section.id==='adults') : '<p class="catalog-pending">Пока нет моделей</p>')+'</div></div>';
  }

  let ids = group ? idsFor(groupKeys(group),leafAudience(section),group.collection) : [];
  if (group?.id === 'adults-apparel') {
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
  if(section) trail.push(link(root,'Каталог'));
  if(group) trail.push(link(sectionURL(section),section.name));
  trail.push('<span aria-current="page">'+safe(title)+'</span>');
  main.innerHTML = '<div class="shell gs-canvas"><nav class="breadcrumb" aria-label="Навигационная цепочка">'+trail.join(icon('chevron-right'))+'</nav>'+
    '<div class="gs-heading"><h1>'+safe(title)+'</h1>'+(!section ? link('?catalog=all','Полная карта каталога','gs-all') : '')+'</div>'+
    (group ? assortment(ids) : section ? department() : catalog())+'</div>';
  if(ids.length) bindList(ids,12);
}
