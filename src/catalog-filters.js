import attributes from './catalog-attributes.json';
import snapshot from './store-snapshot.json';

// Public product specifications, keyed by SKU. Each size keeps its own
// availability and warehouse flags so a different size cannot satisfy a filter.
const dimensions = [
  ['Размер', 'size'], ['Доступность', 'stock'], ['Расположение', 'place'],
  ['Цвет', 'color'], ['Комплектация', 'kit'], ['Состав', 'composition'], ['Покрой', 'cut'],
  ['Вид застежки', 'fastening'], ['Материал верха', 'upper'], ['Материал подкладки', 'lining'],
  ['Материал подошвы', 'soleMaterial'], ['Тип подошвы', 'soleType'], ['Полнота обуви', 'width'],
  ['Назначение обуви', 'purpose'], ['Тип покрытия', 'surface'], ['Размер мяча', 'ballSize'],
  ['Материал', 'material'], ['Вес', 'weight'], ['Вид спорта', 'sport']
];
const flags = {
  stock: {s:'В наличии', o:'Под заказ', t:'В пути'},
  place: {m:'Магазин', w:'Склад', f:'Дальний склад'}
};
const sizes = ['4XS','3XS','2XS','XXS','XS','S','M','L','XL','XXL', ...Array.from({length:16},(_,i)=>(i+2)+'XL')];
const compare = new Intl.Collator('ru', {numeric:true}).compare;
function compareSizes(a,b) {
  const x = sizes.indexOf(a), y = sizes.indexOf(b);
  if (x !== y) return y < 0 ? -1 : x < 0 ? 1 : x-y;
  return compare(a,b);
}
function optionsFor(product, detail) {
  const data = attributes[product.sku];
  const specs = {...Object.fromEntries(detail?.specs || []), ...data?.specs};
  const rows = Object.entries(data?.sizes || {});
  if (!rows.length) {
    for (const size of detail?.sizes || []) {
      const flags = size.available ? 's' : snapshot.products[product.sku]?.request.includes(size.label) ? 'o' : '';
      if (flags) rows.push([size.label,flags]);
    }
  }
  const variants = rows.map(([size,codes]) => {
    const row = {size:[size]};
    for (const [key,labels] of Object.entries(flags)) {
      row[key] = [...codes].map(code=>labels[code]).filter(Boolean);
    }
    return row;
  });
  const values = {};
  for (const [name,key] of dimensions) {
    if (key === 'size' || flags[key]) values[key] = [...new Set(variants.flatMap(row=>row[key]))];
    else values[key] = specs[name] ? [specs[name]] : [];
  }
  if (!values.color.length) {
    // Older catalog cards have a colour only in their original alternative text.
    const color = product.alt?.match(/ (черный|белый|красный|синий|темно-синий|голубой|серый|зеленый|желтый|оранжевый|розовый|фиолетовый|бордовый|салатовый|бежевый)(?= (?:Детский|Женский|Мужской|Унисекс)|$)/i)?.[1];
    if (color) values.color = [color[0].toUpperCase()+color.slice(1).toLowerCase()];
  }
  return {variants,values};
}

export function initCatalogFilters({main,products,details,safe,brand,order,query,onChange}) {
  const panel = main.querySelector('.gs-facets');
  const records = new Map(products.map(p=>[p.sku,optionsFor(p,details[p.sku])]));
  const prices = products.map(p=>p.price).filter(Number.isFinite);
  const fields = [];
  if (prices.length) {
    const range = ['от','до'].map((label,i)=>'<label>'+label+
      '<input type="number" step="any" min="0" inputmode="decimal" aria-label="Цена '+label+
      '" placeholder="'+(i ? Math.max(...prices) : Math.min(...prices))+'"></label>').join('');
    fields.push('<details open><summary>Цена, BYN</summary><div class="gs-price">'+range+'</div></details>');
  }
  for (const [name,key] of dimensions) {
    const options = new Set();
    records.forEach(({values})=>values[key].forEach(value=>options.add(value)));
    if (!options.size) continue;
    const sorted = flags[key] ? Object.values(flags[key]).filter(v=>options.has(v)) :
      [...options].sort(key === 'size' ? compareSizes : compare);
    const rows = sorted.map(value=>'<label><input type="checkbox" name="'+key+'" value="'+safe(value)+
      '"><span>'+safe(value)+'</span></label>').join('');
    const known = [...records.values()].filter(r=>r.values[key].length).length;
    const hint = known < products.length ? '<p class="gs-coverage">Данные есть у '+known+' из '+products.length+' моделей</p>' : '';
    fields.push('<details><summary>'+name+'<small></small></summary>'+hint+'<div class="gs-options gs-'+key+'">'+rows+'</div></details>');
  }
  panel.innerHTML = '<h2>Фильтры</h2>'+fields.join('');
  const actions = main.querySelector('.gs-items .list-actions');
  actions.insertAdjacentHTML('afterend','<div class="gs-selected" role="group" aria-label="Выбранные фильтры"></div>'+
    '<p class="gs-no-results" hidden>Подходящих моделей нет. Измените фильтры или сбросьте их.</p>');
  const chips = actions.nextElementSibling;
  const price = [...panel.querySelectorAll('input[type=number]')];
  const inputs = [...panel.querySelectorAll('input[type=checkbox]')];
  const selected = new Map();
  let active = [];
  const param = 'filters';
  // Keep the entire selection on this history entry, including back from a product.
  const stored = new URLSearchParams(query.get(param) || '');
  for (const select of [brand,order]) {
    const value = stored.get(select.id);
    if ([...select.options].some(o=>o.value===value)) select.value = value;
  }
  price.forEach((input,i)=>{ input.value = stored.get('p'+i) || ''; });
  inputs.forEach(input=>{ input.checked = stored.getAll(input.name).includes(input.value); });

  function read() {
    selected.clear();
    active = inputs.filter(input=>input.checked);
    for (const input of active) {
      if (!selected.has(input.name)) selected.set(input.name,new Set());
      selected.get(input.name).add(input.value);
    }
  }
  read();
  function matches(product) {
    if (price.some((input,i)=>input.value && (product.price == null ||
        (i ? product.price > input.valueAsNumber : product.price < input.valueAsNumber)))) return false;
    if (!selected.size) return true;
    const {variants,values} = records.get(product.sku);
    const variantKeys = [];
    for (const [key,options] of selected) {
      if (key === 'size' || flags[key]) variantKeys.push(key);
      else if (!values[key].some(value=>options.has(value))) return false;
    }
    return !variantKeys.length || variants.some(row=>variantKeys.every(key=>row[key].some(value=>selected.get(key).has(value))));
  }
  function update(count) {
    const params = new URLSearchParams();
    for (const select of [brand,order]) if (select.value) params.set(select.id,select.value);
    price.forEach((input,i)=>{ if (input.value) params.set('p'+i,input.value); });
    active.forEach(input=>params.append(input.name,input.value));
    if ((query.get(param)||'') !== params.toString()) {
      if (params.size) query.set(param,params.toString());
      else query.delete(param);
      history.replaceState(history.state,'','?'+query.toString()+location.hash);
    }
    const controls = [brand,...price,...active].filter(input=>input.value);
    chips.innerHTML = controls.map((input,i)=>{
      const label = input.type === 'number' ? input.getAttribute('aria-label')+' '+input.value+' BYN' : input.value;
      return '<button type="button" data-remove="'+i+'" aria-label="Убрать: '+safe(label)+'">'+safe(label)+'<span aria-hidden="true">×</span></button>';
    }).join('') + (controls.length ? '<button type="button" class="gs-reset">Сбросить всё</button>' : '');
    chips.onclick = event=>{
      const button = event.target.closest('button');
      if (!button) return;
      const remove = button.dataset.remove;
      for (const input of remove === undefined ? controls : [controls[remove]]) {
        if (input.type === 'checkbox') input.checked = false;
        else input.value = '';
      }
      read();
      onChange();
      (chips.querySelector('button') || brand).focus({preventScroll:true});
    };
    for (const badge of panel.querySelectorAll('summary small')) {
      badge.textContent = badge.closest('details').querySelectorAll('input:checked').length || '';
    }
    chips.nextElementSibling.hidden = count > 0;
  }
  panel.addEventListener('input',()=>{ read(); onChange(); });
  return {matches,update};
}
