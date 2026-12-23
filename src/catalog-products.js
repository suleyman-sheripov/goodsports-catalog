// Some imported records carry both the model's age and a family tag such as
// "Детский + Мужской". The latter describes matching kits, not this SKU.
const childTitle = /детск|юниор|\b(kids?|children|child|junior|youth|boys?|girls?|jr|ps)\b/i;
const adultTitle = /мужск|женск|взросл|\b(men|women|adult|unisex)\b/i;
const sharedGear = new Set([
  'riukzaki','sumki','meshok-riukzak','shchitki','vratarskie-perchatki','bandazhi','rukava','polotentsa',
  'miach-dlia-futbola','miach-dlia-futzala','miach-dlia-basketbola','miach-dlia-voleibola',
]);
const juniorRanges = /-(26-29|30-33|34-37|30-31|32-33|34-35)$/;

export function isJunior(product, key) {
  const {sku, title, alt = '', audience = []} = product;
  if (key.endsWith('/detskaya') || key.endsWith('/kids')) return true;
  if (sku.startsWith('KFN') || childTitle.test(title)) return true;
  if (['sapozhki-dlia-razogreva','polucheshki'].includes(key) && juniorRanges.test(title)) return true;
  if (adultTitle.test(title)) return false;
  return /детский(?:\s*\/|$)/i.test(alt) ||
    (audience.includes('kids') && !audience.includes('men') && !audience.includes('women'));
}

// The import encodes unisex as two audience flags and sometimes adds a
// matching junior SKU's family tag. Keep one shopping label per adult model.
export function adultFit(product) {
  if (isJunior(product, '')) return '';
  const tags = product.audience || [];
  if (tags.includes('unisex') || (tags.includes('men') && tags.includes('women')) ||
      /унисекс|\bunisex\b/i.test(product.alt || product.title)) return 'unisex';
  if (tags.includes('women') || /женск|\bwomen(?:'s)?\b/i.test(product.title)) return 'women';
  if (tags.includes('men') || /мужск|\bmen(?:'s)?\b/i.test(product.title)) return 'men';
  return '';
}

export function matchesFit(product, fit) {
  const label = adultFit(product);
  return label === fit || (fit === 'women' && label === 'unisex');
}

function matchesAudience(product, key, audience) {
  if (!audience) return true;
  const tags = product.audience || [];
  const child = isJunior(product, key);
  if (child) return audience === 'kids';
  if (audience === 'kids') return sharedGear.has(key) && !tags.length && !adultTitle.test(product.title);
  if (audience === 'adults') return !tags.length || Boolean(adultFit(product)) || adultTitle.test(product.title);
  return matchesFit(product, audience);
}

// Only apply the marketing brief in the basketball collection and its drill-downs.
// Full equipment categories, e.g. all coaches' boards, remain independent.
const basketballRules = {
  'takticheskie-doski': /баскетбол|basketball/i,
  'bandazhi': /наколен|налокот|колен|локт|knee|elbow|patellar/i,
  'rukava': /sports sleeves|elbow|basketball|баскетбол/i,
  'noski': /sports?|athletic|basketball|баскетбол/i,
  'napulsniki': /wristband|напульсник/i,
  'poviazka-na-golovu': /headband|спортивн/i,
  'setka-dlia-miachei': /сетка|сумка|мешок/i,
  'sportivnye-tablo': /баскетбол|basketball|scoreboard|спортивное табло/i,
  'nasosy': /насос|pump/i,
};
const otherSport = /футбол|волейбол|хокке|теннис|бадминтон|капитанск|football|volleyball|hockey|tennis|soccer/i;
const indoorShoes = {
  'universalnye/krossovki-dlya-badmintona': /бадминтон|badminton/i,
  'universalnye/krossovki-dlya-gandbola': /гандбол|handball/i,
};

export function catalogIds(store, keys, audience, collection) {
  const result = new Set();
  for (const key of new Set(keys)) {
    const rule = indoorShoes[key] || (collection === 'basketball' && basketballRules[key]);
    for (const sku of store.categories[key]?.products || []) {
      const product = store.products[sku];
      if (!product || !matchesAudience(product, key, audience)) continue;
      if (rule && !rule.test(product.title)) continue;
      if (collection === 'basketball' && otherSport.test(product.title)) continue;
      if (key === 'sportivnye-tablo' && collection === 'basketball' && /2 цифры/i.test(product.title)) continue;
      result.add(sku);
    }
  }
  return [...result];
}
