// The top strip keeps its published tree and numeric bookmark indices.
// Both full pickers and section pages use the merchandising plan from column D.
import fullCatalog from './full-catalog.json';
import approvedTree from './catalog-tree.json';
import snapshot from './store-snapshot.json';

import shoes from './shoe-sizes.json';

const largeSizes = {
  id: 'adults-plus', name: 'Большие размеры',
  sizeData: snapshot,
  leaves: Object.keys(snapshot.filterIds).filter(size => parseInt(size, 10) >= 8).map(size => ({ size, name: size })),
};

const largeShoes = {
  id: 'shoes-plus', name: 'Большие размеры',
  sizeData: shoes,
  leaves: Object.keys(shoes.filterIds)
    .sort((a,b) => parseFloat(a.replace(',', '.')) - parseFloat(b.replace(',', '.')))
    .map(size => ({ size, name: size })),
};

// GoodSports lists knee pads only under /bandazhi. Keep original path indices
// for bookmarks, including the leaves after the duplicate in both groups.
function storefrontGroup(group) {
  if (!group.leaves.some(l => l.key === 'nakolenniki')) return group;
  const source = group.leaves;
  return { ...group, source, leaves: source.filter(l => l.key !== 'nakolenniki') };
}
const quickTree = approvedTree.map(section => {
  const groups = section.groups.map(storefrontGroup);
  if (section.id === 'adults') groups.push(largeSizes);
  if (section.id === 'shoes') groups.push(largeShoes);
  return { ...section, groups };
});
const quickSections = new Map(quickTree.map(s => [s.id,s]));
export const tree = fullCatalog.map(section => ({
  ...section,
  groups: section.groups.map(group => {
    if (group.sizes) return largeSizes;
    const leaves = group.direct ? [{key:group.direct,name:group.name}] : group.leaves;
    return { ...group, planned:true, leaves:leaves.map(l => ({
      ...l, url:l.url || (l.key && !l.pending ? 'https://goodsports.by/' + l.key : '')
    })) };
  })
}));
export const treeSections = new Map(tree.map(section => [section.id, section]));
export const treeGroups = new Map([...quickTree,...tree].flatMap(section => section.groups.map(group => [group.id, { section, group }])));
export const catalogUrl = '?catalog=all';
export const mapUrl = '?catalog=map';
export const sectionHref = (section, audience = '') => '?catalog-section=' + encodeURIComponent(section.id) + (audience ? '&audience=' + encodeURIComponent(audience) : '');
export const groupHref = (group, audience = '') => '?catalog-group=' + encodeURIComponent(group.id) + (audience ? '&audience=' + encodeURIComponent(audience) : '');
export function leafKey(leaf, store) {
  if (!leaf?.key) return '';
  if (Object.hasOwn(store.categories,leaf.key)) return leaf.key;
  const baseKey = leaf.key.replace(/\/detskie$/, '');
  return store.categories[baseKey] ? baseKey : '';
}
export function leafAudience(section) { return section.id === 'kids' ? 'kids' : section.id === 'adults' ? 'adults' : ''; }
export function leafHref(section, group, leaf, store, selectedAudience = '') {
  if (group.sizeData) return groupHref(group, selectedAudience) + '&size=' + leaf.size;
  if (leaf.href) return leaf.href;
  if (!leaf.url && !leaf.pending) return '';
  const key = leafKey(leaf, store);
  const audience = selectedAudience || leafAudience(section);
  // Keep the visitor inside the demo, including categories awaiting models.
  if (!key) return leaf.url;
  if (group.collectionBlock) return '?' + new URLSearchParams({category:key,from:section.id, ...(audience ? {audience} : {}), via:group.collectionBlock});
  return '?' + new URLSearchParams({ category: key, from: section.id, ...(audience ? { audience } : {}), 'catalog-path': group.id + ':' + (group.source || group.leaves).indexOf(leaf) });
}
export function leafMarkup(section, group, leaf, store, safe, selectedAudience = '') {
  const href = leafHref(section, group, leaf, store, selectedAudience);
  if (group.sizeData) return '<a class="tree-leaf size-choice" href="' + safe(href) + '">' + safe(leaf.name) + '</a>';
  const source = leaf.url ? ' data-store-url="' + safe(leaf.url) + '"' : '';
  return href ? '<a class="tree-leaf' + (leaf.href==='?collection=kelme-custom'?' custom-entry':'') + '"' + source + ' href="' + safe(href) + '">' + safe(leaf.name) + '</a>' :
    '<span class="tree-leaf tree-unavailable" aria-disabled="true">' + safe(leaf.name) + '<small>Пока недоступно</small></span>';
}
export function findPath(value) {
  const [groupId, index] = (value || '').split(':');
  const entry = treeGroups.get(groupId);
  const source = entry?.group.source || entry?.group.leaves;
  const original = source?.[Number(index)];
  const leaf = original?.key === 'nakolenniki' ? source.find(l => l.key === 'bandazhi') : original;
  return leaf ? { ...entry, leaf } : null;
}
export function teamLink(section) {
  if (!section.team) return '';
  const slug = section.id === 'kids' ? 'kids-team' : 'team';
  return '<a class="team-link" href="?collection='+slug+'">'+section.team+'</a>';
}
export function groupDestination(group) {
  if (group.collection) return '?collection=' + group.collection;
  if (group.direct) return '?category='+group.direct+'&from=balls&catalog-path='+group.id+'%3A0';
  return groupHref(group);
}
// Portraits are reserved for large cards. Keep both menu layouts legible at icon size.
export const portraitSections = new Set(['adults','kids','sports']);
export function menuThumbnail(id, size) {
  const path = portraitSections.has(id) ? 'objects/'+id : id;
  return '<img src="media/templates/menu/'+path+'.webp" width="'+size+'" height="'+size+'" alt="">';
}

function preview(group) {
  if (group.direct) return [];
  if (group.sizeData) return group.leaves;
  const featured = group.leaves.filter(l => l.featured);
  return featured.length ? featured : group.leaves.slice(0, group.previewLimit ?? 7);
}

export function initCatalogNavigation({ store, safe, icon, header, dialog, mobile, query }) {
  const desktopTrigger = document.querySelector('#catalog-trigger');
  const mobileTrigger = document.querySelector('[data-mobile-catalog]');
  const browseNav = document.querySelector('#browse-nav');
  const strip = document.querySelector('#browse-items');
  const panel = document.querySelector('#browse-panel');
  const scrim = document.querySelector('#browse-scrim');
  const title = dialog.querySelector('#catalog-title');
  const back = dialog.querySelector('#catalog-back');
  const content = dialog.querySelector('#catalog-content');
  const shopTrigger = document.querySelector('#shop-trigger');
  const main = document.querySelector('#main');
  const footer = document.querySelector('.site-footer');
  let active = null, hoverTimer, closeTimer, trigger, section = null, group = null;
  const positions = new Map();
  let restoreIndex = '', previousCurrent = null;
  const current = findPath(query.get('catalog-path'))?.section.id || treeGroups.get(query.get('catalog-group'))?.section.id || query.get('catalog-section') || query.get('from') || query.get('section');
  const all = (obj, href, label) => '<a class="tree-all section-link" href="' + safe(href) + '" aria-label="' +
    safe(label + ': ' + obj.name) + '"><span>' + safe(label) + '</span></a>';
  const groupLinks = (s, g) => '<section class="tree-group"><h3><a href="' + safe(groupHref(g)) + '">' + safe(g.name) + '</a></h3><div class="browse-links">' + g.leaves.map(l => leafMarkup(s,g,l,store,safe)).join('') + '</div>' + all(g,groupHref(g),'Смотреть все') + '</section>';
  function syncBrowse() {
    strip.querySelectorAll('button').forEach(b => {
      const selected = b.dataset.treeSection === active?.id;
      b.setAttribute('aria-expanded', String(selected));
      b.parentElement.classList.toggle('is-open', selected);
    });
  }
  function closeBrowse(restore = false) {
    clearTimeout(hoverTimer); clearTimeout(closeTimer);
    if (!active) return;
    const button = strip.querySelector('[data-tree-section="' + active.id + '"]');
    active = null; panel.hidden = true; syncBrowse();
    if (restore) button?.focus({preventScroll:true});
  }
  function openBrowse(s) {
    clearTimeout(hoverTimer); clearTimeout(closeTimer);
    if (!s || dialog.open || mobile.matches || active === s) return;
    active = s;
    panel.innerHTML = '<div class="browse-panel-inner"><div class="browse-heading"><h2>' + safe(s.name) + '</h2>' + all(s,sectionHref(s),'Весь раздел') + '<button type="button" class="icon-button" data-browse-close aria-label="Закрыть раздел">' + icon('close') + '</button></div><div class="tree-desktop-grid">' + s.groups.map(g=>groupLinks(s,g)).join('') + '</div></div>';
    panel.style.setProperty('--browse-bottom',Math.max(browseNav.getBoundingClientRect().bottom,0)+'px');
    panel.hidden = false; panel.scrollTop = 0; syncBrowse();
  }
  const newLink = dialog.querySelector('.catalog-quick a[href="?section=new"]');
  if (current === 'new') newLink.setAttribute('aria-current','page');
  const arrivals = newLink.cloneNode(true);
  arrivals.className = 'tree-section-card new-arrivals';
  const stripLink = newLink.cloneNode(false);
  stripLink.textContent = 'Новинки';
  const firstItem = document.createElement('li');
  firstItem.className = 'browse-item';
  firstItem.append(stripLink);
  strip.innerHTML = quickTree.map(s=>'<li class="browse-item"><button type="button" data-tree-section="'+s.id+'" aria-expanded="false" aria-controls="browse-panel"'+(current===s.id?' aria-current="true"':'')+'>'+safe(s.name)+'</button></li>').join('');
  strip.prepend(firstItem);
  const controls = Array.from(strip.querySelectorAll('a,button'));
  const from = el => quickSections.get(el?.closest?.('[data-tree-section]')?.dataset.treeSection);
  // The direct link shares the strip with section buttons but has no flyout.
  stripLink.addEventListener('focus',()=>closeBrowse());
  stripLink.addEventListener('pointerenter',e=>{
    if (e.pointerType === 'mouse') closeBrowse();
  });
  strip.addEventListener('pointerover', e => {
    if(e.pointerType!=='mouse'||!from(e.target)||e.target.closest('button')?.contains(e.relatedTarget))return;
    clearTimeout(hoverTimer); clearTimeout(closeTimer);
    hoverTimer=setTimeout(()=>openBrowse(from(e.target)),80);
  });
  strip.addEventListener('pointerleave',()=>clearTimeout(hoverTimer));
  browseNav.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
  browseNav.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse'&&!panel.contains(document.activeElement))closeTimer=setTimeout(()=>closeBrowse(),180);
  });
  browseNav.addEventListener('click',e=>{
    if(e.target.closest('[data-browse-close]')){closeBrowse(true);return;}
    const s=from(e.target); if(!s)return;
    openBrowse(s);
    if(e.detail===0)panel.querySelector('.tree-leaf[href], .tree-all')?.focus();
  });
  browseNav.addEventListener('keydown',e=>{
    const s=from(e.target);
    if(controls.includes(e.target)&&(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End')){
      e.preventDefault();
      const index = controls.indexOf(e.target);
      const next = e.key==='Home' ? 0 : e.key==='End' ? controls.length-1
        : (index + (e.key==='ArrowRight' ? 1 : -1) + controls.length) % controls.length;
      const target = controls[next];
      target.focus();
      if(active && from(target)) openBrowse(from(target));
    } else if(s&&e.key==='ArrowDown'){
      e.preventDefault();openBrowse(s);panel.querySelector('.tree-leaf[href], .tree-all')?.focus();
    } else if(s&&active===s&&e.key==='Tab'&&!e.shiftKey){
      e.preventDefault();panel.querySelector('.tree-leaf[href], .tree-all')?.focus();
    }
  });
  browseNav.addEventListener('focusout',e=>{if(e.relatedTarget&&!browseNav.contains(e.relatedTarget))closeBrowse();});
  scrim.addEventListener('pointerdown',e=>e.preventDefault());
  scrim.addEventListener('click',()=>closeBrowse(true));
  document.addEventListener('pointerdown',e=>{if(active&&e.target!==scrim&&!browseNav.contains(e.target))closeBrowse();});
  // The dialog header stays mounted while the selected section changes.
  const desktopFrame = dialog.querySelector('.desktop-catalog-frame');
  const mobileFrame = dialog.querySelector('.tree-picker-frame');
  const desktopTabs = dialog.querySelector('#catalog-tabs');
  const desktopTitle = dialog.querySelector('#desktop-catalog-title');
  const desktopContent = dialog.querySelector('#desktop-catalog-content');
  const openSection = dialog.querySelector('#open-section');
  let desktopSection = treeSections.get(current) || tree[0];
  let desktopHoverTimer;
  // These are direct links in the store's full menu, outside the hover strip.
  const directLinks = '<a href="https://goodsports.by/nanesenie">Нанесение</a><a href="https://goodsports.by/sportivnoe-pitanie">Спортивное питание</a>';
  desktopTabs.innerHTML = tree.map(s=>'<button class="catalog-tab" type="button" data-desktop-section="'+s.id+'" aria-controls="desktop-catalog-content" aria-pressed="false">'+menuThumbnail(s.id,38)+'<span>'+safe(s.name)+'</span></button>').join('');
  desktopTabs.insertAdjacentHTML('beforeend', '<div class="catalog-direct">'+directLinks+'</div>');
  const narrowDesktop=window.matchMedia('(max-width:1100px)');
  function positionTeamLink() {
    const link=desktopFrame.querySelector('.team-link');
    if (!link) return;
    if (narrowDesktop.matches) desktopContent.prepend(link);
    else openSection.after(link);
  }
  narrowDesktop.addEventListener('change',positionTeamLink);
  function renderDesktop(s=desktopSection, expanded=false) {
    desktopSection=s;
    desktopTitle.textContent=s.name;
    desktopTabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.desktopSection===s.id)));
    openSection.href = sectionHref(s);
    const blocks = s.groups.map(g => {
      const shown = expanded ? g.leaves : preview(g);
      const links = shown.map(l=>leafMarkup(s,g,l,store,safe).replace('class="tree-leaf','class="catalog-link tree-leaf')).join('');
      const url = safe(groupDestination(g));
      const label = g.cta || 'Смотреть все';
      const action = g.direct ? '' : g.switch
        ? '<button class="group-all section-link" type="button" data-switch="'+g.switch+'"><span>Все аксессуары</span></button>'
        : '<a class="group-all section-link" href="'+url+'" aria-label="'+safe(label+': '+g.name)+'"><span>'+safe(label)+'</span></a>';
      const cross = g.cross ? '<a class="group-all cross-link section-link" href="'+g.cross.href+'"><span>'+safe(g.cross.name)+'</span></a>' : '';
      return '<section class="catalog-group'+(shown.length?'':' compact-group')+'" data-group="'+g.id+'">' +
        '<h3><a'+(g.direct?' class="tree-all"':'')+' href="'+url+'">'+safe(g.name)+'</a></h3>'+
        (g.sizeData ? '<div class="catalog-sizes">'+links+'</div>' : links) + action + cross + '</section>';
    });
    desktopContent.innerHTML='<div class="full-groups">'+blocks.join('')+'</div>'+
      '<div class="end-link"><a class="tree-map-link" href="'+mapUrl+'">Полная карта каталога</a></div>';
    desktopFrame.querySelector('.team-link')?.remove();
    openSection.insertAdjacentHTML('afterend',teamLink(s));
    positionTeamLink();
    desktopContent.scrollTop=0;
  }
  desktopContent.addEventListener('click',e=>{
    const jump=e.target.closest('[data-switch]');
    if (!jump) return;
    clearTimeout(desktopHoverTimer);
    renderDesktop(treeSections.get(jump.dataset.switch),true);
    desktopTitle.focus({preventScroll:true});
  });
  function openDesktop(event, initialSection) {
    if(dialog.open){dialog.close();return;}
    closeBrowse();
    trigger=event?.currentTarget||desktopTrigger;
    if(initialSection)desktopSection=initialSection;
    header.removeAttribute('data-scroll-hidden');
    dialog.classList.remove('tree-picker');
    desktopFrame.hidden=false;mobileFrame.hidden=true;
    dialog.setAttribute('aria-labelledby','desktop-catalog-title');
    desktopTrigger.setAttribute('aria-expanded','true');
    desktopTrigger.querySelector('[data-icon]').innerHTML=icon('close');
    renderDesktop();
    dialog.showModal();
    desktopTabs.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  desktopTabs.addEventListener('click',e=>{
    const button=e.target.closest('[data-desktop-section]');
    if(button){clearTimeout(desktopHoverTimer);renderDesktop(treeSections.get(button.dataset.desktopSection));}
  });
  desktopTabs.addEventListener('pointerover',e=>{
    const button=e.target.closest('[data-desktop-section]');
    if(e.pointerType!=='mouse'||!button||button.contains(e.relatedTarget))return;
    clearTimeout(desktopHoverTimer);
    desktopHoverTimer=setTimeout(()=>{if(dialog.open&&!mobile.matches)renderDesktop(treeSections.get(button.dataset.desktopSection));},140);
  });
  desktopTabs.addEventListener('pointerleave',()=>clearTimeout(desktopHoverTimer));
  desktopTabs.addEventListener('keydown',e=>{
    const button=e.target.closest('[data-desktop-section]');
    if(!button||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    clearTimeout(desktopHoverTimer);
    const i=tree.findIndex(s=>s.id===button.dataset.desktopSection);
    const next=e.key==='Home'?0:e.key==='End'?tree.length-1:(i+(e.key==='ArrowDown'?1:-1)+tree.length)%tree.length;
    renderDesktop(tree[next]);desktopTabs.children[next].focus();
  });
  // Illustrated, sequential picker for mobile only.
  let accessoryOrigin = null;
  const positionKey=()=>group?.id||section?.id||'root';
  const remember=()=>positions.set(positionKey(),content.scrollTop);
  const quick='<nav class="tree-quick" aria-label="Другие подборки"><a href="?section=all">Все товары</a><a href="?section=adults&amp;audience=women">Женщинам</a><a href="?section=adults&amp;audience=men">Мужчинам</a><a href="?section=brands">Бренды</a><a href="?section=premium">Премиум</a><a href="?section=style">Стиль</a>'+directLinks+'</nav>';
  function renderPicker(focus = true) {
    const label=group?.name||section?.name||'Каталог';
    title.textContent=label;back.hidden=!section;
    const crumb=dialog.querySelector('#tree-path');
    crumb.textContent=group?section.name:section?'Каталог':'';
    crumb.hidden=!section;
    if(!section){
      content.innerHTML='<div class="tree-sections">'+tree.map(s=>'<button class="tree-section-card" data-select-section="'+s.id+'" type="button">'+menuThumbnail(s.id,88)+'<span>'+safe(s.name)+'</span></button>').join('')+'</div>'+quick+'<a class="tree-map-link" href="'+mapUrl+'">Полная карта каталога</a>';
      content.querySelector('.tree-sections').prepend(arrivals);
    } else if(!group) {
      content.innerHTML='<div class="tree-section-intro">'+all(section,sectionHref(section),'Весь раздел')+teamLink(section)+'</div>'+
        '<div class="tree-group-list">'+section.groups.map(g=>{
          const inner='<span>'+safe(g.name)+'</span>'+icon('chevron-right');
          if (!preview(g).length && !accessoryOrigin)
            return '<a class="tree-group-row" href="'+safe(groupDestination(g))+'">'+inner+'</a>';
          return '<button data-select-group="'+g.id+'" class="tree-group-row" type="button">'+inner+'</button>';
        }).join('')+'</div>';
    } else {
      const items=accessoryOrigin ? group.leaves : preview(group);
      const action=group.switch ? '<button type="button" class="tree-all section-link" data-switch="'+group.switch+'"><span>Все аксессуары</span></button>' :
        '<a class="tree-all section-link" href="'+safe(groupDestination(group))+'"><span>'+safe(group.cta||'Смотреть все')+'</span></a>';
      content.innerHTML='<div class="tree-leaf-list">'+items.map(l=>leafMarkup(section,group,l,store,safe)).join('')+'</div>'+
        '<div class="tree-section-intro">'+action+(group.cross?'<a class="tree-all section-link" href="'+safe(group.cross.href)+'"><span>'+safe(group.cross.name)+'</span></a>':'')+'</div>';
    }
    content.scrollTop=positions.get(positionKey())||0;
    if(focus){
      if(restoreIndex){
        const previous=content.querySelector('[data-select-section="'+restoreIndex+'"],[data-select-group="'+restoreIndex+'"]');
        previous?.focus({preventScroll:true});restoreIndex='';
      } else title.focus({preventScroll:true});
    }
  }
  function openPicker(event, initialSection=null){
    if(!mobile.matches){openDesktop(event,initialSection);return;}
    if(dialog.open){dialog.close();return;}
    closeBrowse();
    trigger=event?.currentTarget||mobileTrigger;
    dialog.classList.add('tree-picker');
    desktopFrame.hidden=true;mobileFrame.hidden=false;
    dialog.setAttribute('aria-labelledby','catalog-title');
    section=initialSection;group=null;accessoryOrigin=null;positions.clear();restoreIndex='';
    header.removeAttribute('data-scroll-hidden');
    dialog.style.setProperty('--tree-top',(mobile.matches ? header.offsetHeight : Math.max(0, header.getBoundingClientRect().bottom))+'px');
    desktopTrigger.setAttribute('aria-expanded','true');mobileTrigger.setAttribute('aria-expanded','true');
    previousCurrent=document.querySelector('.mobile-nav [aria-current]');
    if(previousCurrent && previousCurrent!==mobileTrigger)previousCurrent.removeAttribute('aria-current');
    mobileTrigger.setAttribute('aria-current','true');
    // Non-modal so header search and bottom navigation stay reachable.
    dialog.show();
    main.inert=true;footer.inert=true;
    renderPicker();
  }
  desktopTrigger.addEventListener('click',openPicker);
  mobileTrigger.addEventListener('click',openPicker);
  content.addEventListener('click',e=>{
    const s=e.target.closest('[data-select-section]'),g=e.target.closest('[data-select-group]');
    if(e.target.closest('[data-switch]')){
      remember();accessoryOrigin={section:section.id,group:group.id};
      section=treeSections.get('accessories');group=null;renderPicker();
    } else if(s){remember();section=treeSections.get(s.dataset.selectSection);group=null;renderPicker();}
    else if(g){remember();group=treeGroups.get(g.dataset.selectGroup).group;renderPicker();}
    else if(e.target.closest('a')) {
      remember();
      history.replaceState({...history.state, gsCatalogReturn: { section:section?.id, group:group?.id, accessoryOrigin, positions:[...positions] }},'');
    }
  });
  back.addEventListener('click',()=>{
    remember();restoreIndex=group?.id||section?.id||'';if(group)group=null;
    else if(accessoryOrigin){
      section=treeSections.get(accessoryOrigin.section);
      group=treeGroups.get(accessoryOrigin.group).group;accessoryOrigin=null;
    } else section=null;
    renderPicker();
  });
  dialog.querySelectorAll('[data-close-menu]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
  dialog.addEventListener('click',e=>{if(e.target===dialog&&!mobile.matches)dialog.close();});
  dialog.addEventListener('close',()=>{
    clearTimeout(desktopHoverTimer);
    main.inert=false;footer.inert=false;
    desktopTrigger.querySelector('[data-icon]').innerHTML=icon('menu');
    desktopTrigger.setAttribute('aria-expanded','false');mobileTrigger.setAttribute('aria-expanded','false');
    if(!mobileFrame.hidden){
      mobileTrigger.removeAttribute('aria-current');
      if(previousCurrent)previousCurrent.setAttribute('aria-current', previousCurrent===mobileTrigger?'true':'page');
      previousCurrent=null;
    }
    trigger?.focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(dialog.open){e.preventDefault();dialog.close();}
    else if(active){e.preventDefault();closeBrowse(true);}
  });
  shopTrigger.addEventListener('click',()=>{if(dialog.open)dialog.close();});
  mobile.addEventListener('change',()=>{closeBrowse();if(dialog.open)dialog.close();});
  new ResizeObserver(()=>{if(dialog.open&&mobile.matches)dialog.style.setProperty('--tree-top',header.offsetHeight+'px');}).observe(header);
  window.addEventListener('pageshow', e => {
    const saved = history.state?.gsCatalogReturn;
    if (!saved || (!e.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward')) return;
    const {gsCatalogReturn, ...rest} = history.state;
    history.replaceState(rest,'');
    if(!mobile.matches){if(!dialog.open)openDesktop(null,treeSections.get(saved.section)||null);return;}
    if(!dialog.open)openPicker(null,treeSections.get(saved.section)||null);
    section=treeSections.get(saved.section)||null;
    group=treeGroups.get(saved.group)?.group||null;
    accessoryOrigin=saved.accessoryOrigin||null;
    positions.clear(); saved.positions.forEach(([k,v])=>positions.set(k,v));
    renderPicker(false);
  });
  if(query.has('menu'))openPicker(null,treeSections.get(query.get('menu'))||null);
  return () => closeBrowse();
}
