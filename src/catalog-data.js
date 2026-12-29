import attributes from './catalog-attributes.json';
import assortment from './assortment.json';
import snapshot from './store-snapshot.json';
import shoes from './shoe-sizes.json';

// Public category listings can give the same indoor shoe different names.
// Use their ordered SKU lists, without changing its identity in the basket.
export function applyAssortment(store) {
  Object.assign(store.products, assortment.products);
  for (const [sku, price] of Object.entries(assortment.prices)) {
    store.products[sku] = { ...store.products[sku], ...price };
  }
  for (const sku of assortment.unavailable) {
    store.products[sku] = { ...store.products[sku], price: null, unavailable: true };
  }
  for (const [key, titles] of Object.entries(assortment.titles)) {
    store.categories[key] = { ...store.categories[key], products: Object.keys(titles) };
  }
}

export function applySportTitles(products, key, group) {
  const section = group === 'sports-badminton' ? 'universalnye/krossovki-dlya-badmintona'
    : group === 'sports-handball' || group === 'handball' ? 'universalnye/krossovki-dlya-gandbola' : key;
  if (!Object.hasOwn(assortment.titles, section)) return;
  for (const [sku, title] of Object.entries(assortment.titles[section])) {
    products[sku] = { ...products[sku], title };
  }
}

export const newProducts = assortment.new;

export function stockLabel(product, detail) {
  if (product.unavailable) return 'Нет в наличии';
  const sizes = detail?.sizes;
  if (!sizes?.length) return product.order ? 'Под заказ' : undefined;
  if (sizes.some(size => size.available)) return;
  if (sizes.some(size => size.codes?.includes('o'))) return 'Под заказ';
  if (sizes.some(size => size.codes?.includes('t'))) return 'В пути';
  if (sizes.some(size => size.codes?.includes('r'))) return 'По заявке';
}

// Size flags belong to one physical variant. Keep the original flags for the
// filters, and only enable stocked variants in the local basket.
export function catalogDetails(products, original) {
  const details = { ...original };
  const order = ['3XS','2XS','XS','S','M','L','XL', ...Object.keys(snapshot.filterIds)];
  for (const [sku, data] of Object.entries(snapshot.products)) {
    const sizes = order.filter(label => data.available.includes(label) || data.request.includes(label))
      .map(label => ({ label, available: data.available.includes(label), codes: data.available.includes(label) ? 's' : 'o' }));
    details[sku] = { ...details[sku], sizes, sizeGuide: data.sizeGuide };
  }
  for (const [sku, data] of Object.entries(shoes.details)) {
    details[sku] = { ...details[sku], ...data };
  }
  for (const [sku, record] of Object.entries(attributes)) {
    if (!products[sku]) continue;
    const detail = details[sku] || {};
    const specs = { Бренд: products[sku].brand, ...Object.fromEntries(detail.specs || []), ...record.specs };
    const rows = Object.entries(record.sizes);
    // JS enumerates integer keys before half sizes, regardless of source order.
    if (rows.every(([label]) => /^\d+(?:[.,]\d+)?$/.test(label))) {
      rows.sort(([a],[b]) => Number(a.replace(',', '.')) - Number(b.replace(',', '.')));
    }
    details[sku] = {
      ...detail,
      color: specs['Цвет'] || detail.color,
      specs: Object.entries(specs).filter(([, value]) => value),
      sizes: products[sku].unavailable ? [] : rows.length ? rows.map(([label, codes]) => ({
        label, codes, available: codes.includes('s'),
        note: codes.includes('s') ? '' : [codes.includes('o') && 'Под заказ', codes.includes('t') && 'В пути', codes.includes('r') && 'По заявке'].filter(Boolean).join(' / ')
      })) : detail.sizes
    };
  }
  return details;
}
