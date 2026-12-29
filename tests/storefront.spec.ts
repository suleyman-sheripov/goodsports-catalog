import { expect, test } from '@playwright/test';

// Exercise the local demo without waiting for third-party product photography.
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', route =>
    route.request().resourceType() === 'image' ? route.abort() : route.continue());
});

test('loads the home page and changes each campaign with its own image and action', async ({ page }, testInfo) => {
  await page.goto('./');
  const slides = page.locator('.hero-options button');
  const banner = page.locator('.hero-banner');
  await expect(slides).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  const initialHeight = await banner.evaluate(element => element.getBoundingClientRect().height);
  expect(initialHeight).toBeLessThan(testInfo.project.name === 'desktop' ? 325 : 465);
  for (const [index, title, image] of [
    [0, 'Играй в своём', 'football'],
    [1, 'Футзалки', 'futsal'],
    [2, 'Ищете надёжного поставщика?', 'dealers'],
    [3, 'Экипировка команд под ключ', 'teams'],
  ] as const) {
    await slides.nth(index).click();
    await expect(slides.nth(index)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(image === 'dealers' && testInfo.project.name === 'mobile' ? 'Спорттовары оптом' : title);
    await expect(page.locator('#hero-photo')).toHaveAttribute('src', `media/banner-${image}.webp`);
    await expect.poll(() => page.locator('#hero-photo').evaluate((photo: HTMLImageElement) => photo.naturalWidth)).toBeGreaterThan(0);
    expect(await banner.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);
  }
  await expect(page.locator('.quick-grid a')).toHaveCount(6);
  await expect(page.locator('.product-row .card')).toHaveCount(13);
});

test('advances to the next campaign automatically and keeps a manually selected campaign while focused', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Играй в своём');
  await expect(page.locator('.hero-progress-fill')).toHaveCount(1);
  await page.clock.fastForward(6500);
  await expect(heading).toHaveText('Футзалки');
  await page.locator('.hero-options button').nth(3).focus();
  await page.keyboard.press('Enter');
  await page.clock.fastForward(13000);
  await expect(heading).toHaveText('Экипировка команд под ключ');
});

test('opens the catalog from the header and sorts a category', async ({ page }, testInfo) => {
  await page.goto('./');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Меню магазина' }).tap();
    await expect(page.getByRole('dialog').getByText('Доставка и оплата')).toBeVisible();
    await page.getByRole('button', { name: 'Закрыть меню' }).tap();
    await page.locator('[data-mobile-catalog]').tap();
    const catalog = page.getByRole('dialog');
    await expect(catalog).toBeVisible();
    await catalog.locator('[data-select-section=adults]').tap();
    await expect(catalog.locator('#catalog-content')).toBeVisible();
    await catalog.getByRole('button', { name: 'Закрыть каталог' }).filter({ visible: true }).tap();
    await expect(catalog).toBeHidden();
  } else {
    const category = page.getByRole('button', { name: 'Взрослым', exact: true });
    const panel = page.locator('#browse-panel');
    const scrim = page.locator('#browse-scrim');
    await category.hover();
    await expect(panel).toBeVisible();
    await expect(scrim).toHaveCSS('opacity', '1');
    await expect(category).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.browse-items svg')).toHaveCount(0);
    await expect(panel.locator('.browse-heading .tree-all')).toHaveCount(1);
    await expect(panel.locator('.browse-heading .tree-all')).toHaveText('Весь раздел');
    await panel.locator('.browse-links a').first().hover();
    await expect(scrim).toBeVisible();
    await scrim.click({ position: { x: 4, y: page.viewportSize()!.height - 12 } });
    await expect(panel).toBeHidden();
    await expect(scrim).toBeHidden();
    await category.press('ArrowDown');
    await expect(scrim).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(scrim).toBeHidden();
    await expect(category).toBeFocused();
  }
  await page.goto('?category=futzalki');
  await expect(page.locator('.product-grid .card').first()).toBeVisible();
  await page.locator('#sort-products').selectOption('low');
  const prices = await page.locator('.card-price').allTextContents();
  const values = prices.map(price => Number(price.replace(/[^\d,]/g, '').replace(',', '.'))).filter(Boolean);
  expect(values.length).toBeGreaterThan(1);
  expect(values).toEqual([...values].sort((a, b) => a - b));
  if (testInfo.project.name === 'desktop') {
    await page.setViewportSize({ width: 761, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(761);
  }
});

test('returns the mobile header on upward scroll and opens search', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Играй в своём' })).toBeVisible();
  const header = page.locator('#header');
  await page.evaluate(() => window.scrollTo(0, 800));
  await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().top)).toBe(0);
  await header.getByRole('button', { name: 'Открыть поиск' }).tap();
  const search = header.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('FN4191001-000-WOM');
  await search.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Поиск: «FN4191001-000-WOM»');
  await expect(page.getByRole('link', { name: 'Ветровка Windbreaker Black', exact: true }).first()).toBeVisible();
});

test('preserves product links, gallery, sizes, and favorites across routes', async ({ page }, testInfo) => {
  await page.goto('./');
  await page.locator('.card-image[href*="FN4191001-000-WOM"]').click();
  await expect(page).toHaveURL(/\?product=FN4191001-000-WOM/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ветровка Windbreaker Black');
  if (testInfo.project.name === 'mobile') {
    await expect(page.getByRole('tab', { name: 'Характеристики' })).toHaveAttribute('aria-selected','true');
    await expect(page.getByRole('tabpanel', { name: 'Характеристики' })).toBeVisible();
    await expect(page.locator('.product-choices .product-receipt')).toBeVisible();
  } else {
    const details = page.getByRole('tablist', { name: 'Информация о товаре' });
    await expect(details.getByRole('tab', { name: 'Характеристики' })).toHaveAttribute('aria-selected', 'true');
    await details.getByRole('tab', { name: 'Оплата и доставка' }).click();
    await expect(page.getByRole('tabpanel', { name: 'Оплата и доставка' })).toBeVisible();
    await details.getByRole('tab', { name: 'Оплата и доставка' }).press('Home');
    await expect(page.getByRole('tabpanel', { name: 'Характеристики' })).toBeVisible();
  }
  const original = await page.locator('#product-photo').getAttribute('src');
  await page.getByRole('button', { name: 'Фото 2', exact: true }).click();
  await expect(page.locator('#product-photo')).not.toHaveAttribute('src', original!);
  await page.getByRole('button', { name: 'XS', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Размер XS выбран');
  await page.locator('.product-save').click();
  await expect(page.locator('.product-save')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('?saved=1');
  await expect(page.locator('.product-grid .card')).toHaveCount(1);
  await page.locator('.product-grid .favorite').click();
  await expect(page.getByText('Список пока пуст')).toBeVisible();
});

test('unchanged top strip: every section, group and leaf matches the source with working destinations', async ({ page }, testInfo) => {
  test.setTimeout(120000);
  const tree = JSON.parse((await import('node:fs')).readFileSync(new URL('../src/catalog-tree.json', import.meta.url), 'utf8'));
  await page.goto('./');
  const isMobile = testInfo.project.name === 'mobile';
  test.skip(isMobile);
  const visited = [];
  for (const section of tree) {
    await page.locator('[data-tree-section="'+section.id+'"]').hover();
    await expect(page.locator('#browse-panel .browse-heading h2')).toHaveText(section.name);
    const all = page.locator('#browse-panel .browse-heading .section-link');
    await expect(all).toHaveText('Весь раздел');
    await expect(all).toHaveAttribute('href','?catalog-section='+section.id);
    for (const [index, group] of section.groups.entries()) {
      const groupEl = page.locator('#browse-panel .tree-group').nth(index);
      await expect(groupEl.locator('.section-link:last-child')).toHaveText('Смотреть все');
      await expect(groupEl.locator('.tree-all')).toHaveAttribute('href','?catalog-group='+group.id);
      const leaves = groupEl.locator('.tree-leaf');
      // Both legacy knee-pad paths now resolve through the existing bandazhi entry.
      const visible = group.leaves.filter((l: {key:string}) => l.key !== 'nakolenniki');
      await expect(leaves).toHaveCount(visible.length);
      const actual = await leaves.evaluateAll(nodes => nodes.map(el => ({
        name: el.firstChild?.textContent,
        url: el.getAttribute('data-store-url'),
        href: el.getAttribute('href'),
        disabled: el.getAttribute('aria-disabled'),
      })));
      for (const [j, leaf] of visible.entries()) {
        const item = actual[j];
        expect(item.name).toBe(leaf.name);
        if (leaf.url) {
          expect(item.url).toBe(leaf.url);
          expect(item.href).toMatch(/^(\?category=|https:\/\/goodsports\.by\/)/);
        } else expect(item.disabled).toBe('true');
        visited.push(item.name);
      }
    }
    await page.keyboard.press('Escape');
  }
  expect(visited).toHaveLength(374);
  expect(visited.filter(x=>x==='Бандажи и наколенники')).toHaveLength(3);
});

test('opens category, product, browser back and direct group routes', async ({ page }, testInfo) => {
  await page.goto('./');
  const mobile = testInfo.project.name==='mobile';
  if(mobile){
    await page.locator('[data-mobile-catalog]').click();
    await page.locator('[data-select-section="adults"]').click();
    await page.locator('[data-select-group="adults-form"]').click();
    await page.locator('#catalog-content .tree-leaf[href]').first().click();
  }else{
    await page.locator('[data-tree-section="adults"]').hover();
    await page.locator('#browse-panel .tree-leaf[href]').first().click();
  }
  await expect(page.getByRole('heading',{level:1})).toHaveText('Футбольная форма');
  await expect(page.locator('.assortment-link a')).toHaveAttribute('href',mobile ?
    'https://goodsports.by/futbolnaia-forma/filter?attributes=384,437,8420' : 'https://goodsports.by/futbolnaia-forma');
  await page.reload();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Футбольная форма');
  await page.locator('.product-grid .card-image').first().click();
  await expect(page.locator('.product-page')).toBeVisible();
  if(mobile) await page.locator('.product-back').click(); else await page.goBack();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Футбольная форма');
  await page.goto('?catalog-group=kids-1');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Одежда');
  await expect(page.locator('[data-store-url="https://goodsports.by/sportivnye-kostiumy/detskie"]')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Одежда');
});

test('desktop Catalog restores the sidebar menu; illustrated cards stay mobile-only', async ({ page }, testInfo) => {
  await page.goto('./');
  const dialog=page.locator('#catalog-dialog');
  if(testInfo.project.name==='mobile'){
    await page.locator('[data-mobile-catalog]').click();
    await expect(dialog.locator('.tree-section-card')).toHaveCount(12);
    await expect(dialog.locator('[data-select-section]')).toHaveCount(11);
    await expect(dialog.locator('.desktop-catalog-frame')).toBeHidden();
    await dialog.locator('[data-select-section="shoes"]').click();
    await expect(dialog.locator('.tree-group-row').first()).toBeVisible();
    return;
  }
  await page.locator('#catalog-trigger').click();
  await expect(dialog.locator('.desktop-catalog-frame')).toBeVisible();
  await expect(dialog.locator('.tree-picker-frame')).toBeHidden();
  await expect(dialog.locator('.catalog-tab')).toHaveCount(11);
  await expect(dialog.locator('.full-groups .catalog-group')).toHaveCount(6);
  await expect(dialog.locator('#desktop-catalog-title')).toHaveText('Взрослым');
  await expect(dialog.locator('[data-desktop-audience]')).toHaveCount(0);
  await expect(dialog.locator('#open-section')).toHaveAttribute('href','?catalog-section=adults');
  await dialog.locator('[data-desktop-section="shoes"]').hover();
  await expect(dialog.locator('#desktop-catalog-title')).toHaveText('Обувь');
  await expect(dialog.locator('.catalog-link').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#catalog-trigger')).toBeFocused();
  await page.locator('[data-tree-section="shoes"]').hover();
  await expect(page.locator('#browse-panel')).toBeVisible();
});

test('adult size selections, category illustrations and card basket', async ({page},testInfo)=>{
  await page.goto('./');
  if(testInfo.project.name==='desktop'){
    await page.locator('#catalog-trigger').click();
    await expect(page.locator('.catalog-tab img')).toHaveCount(11);
    await expect(page.locator('.desktop-catalog-frame .menu-feature')).toHaveCount(0);
    await page.locator('.desktop-catalog-frame .size-choice').filter({hasText:/^8XL$/}).click();
    await expect(page).toHaveURL(/size=8XL/);
  } else {
    await page.locator('[data-mobile-catalog]').click();
    await page.locator('[data-select-section=adults]').click();
    await page.locator('[data-select-group=adults-plus]').click();
    await page.locator('#catalog-content .size-choice').filter({hasText:/^8XL$/}).click();
  }
  await expect(page.locator('.size-links [aria-current]')).toHaveText('8XL');
  await expect(page.locator('.card-cart').first()).toBeVisible();
  await page.locator('.card-cart').first().click();
  await expect(page.locator('#basket fieldset [aria-pressed=true]')).toHaveText('8XL');
  await page.locator('.basket-cta').click();
  await expect(page.locator('.basket-qty span')).toHaveText('1');
  await page.getByRole('button',{name:'Увеличить количество'}).click();
  await expect(page.locator('.basket-qty span')).toHaveText('2');
  await page.reload();
  await page.locator('a[href="https://goodsports.by/cart"]:visible').first().click();
  await expect(page.locator('.basket-qty span')).toHaveText('2');
  await page.getByRole('button',{name:'Удалить'}).click();
  await expect(page.locator('#basket')).toContainText('пока пусто');
});

test('banner, category bounds and surface backgrounds',async ({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop');
  await page.goto('./');
  await expect(page.locator('[data-pitch]')).toHaveCount(4);
  for(const width of [1000,1100,1280,1440,1920]){
    await page.setViewportSize({width,height:900});
    await page.evaluate(()=>document.fonts.ready);
    const rects=await page.evaluate(()=>{
      const r=(sel:string)=>document.querySelector(sel)!.getBoundingClientRect();
      return {delta:Math.abs(r('.hero-banner').width-r('.quick-grid').width), below:r('.quick-grid').top >= r('.hero-banner').bottom,
      clipped:[...document.querySelectorAll('.quick-grid a')].filter(a=>a.scrollHeight>a.clientHeight+1||a.scrollWidth>a.clientWidth+1).length};
    });
    expect(rects.below).toBe(true);
    expect(rects.delta).toBeLessThan(1);
    expect(rects.clipped).toBe(0);
  }
});

test('the header, campaigns, product rows and footer share the storefront grid', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  const sizes = mobile ? [[320, 16], [390, 16]] : [[768, 16], [1440, 16], [1920, 140]];
  await page.goto('./');
  await page.locator('.card-image').first().waitFor();
  for (const [width, margin] of sizes) {
    await page.setViewportSize({ width, height: 900 });
    const mark = mobile ? 'variant-08-on-light.svg' : width < 992 ? 'mobileLogo.svg' : 'logo.svg';
    await expect(page.locator('.brand-home img')).toHaveAttribute('src','media/'+mark);
    const grid = await page.evaluate(async () => {
      await document.fonts.ready;
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const logos = [...document.querySelectorAll<HTMLImageElement>('.brand-home img, .footer-logo img')];
      await Promise.all(logos.map(img => img.decode()));
      return {
        marks: logos.map(img => img.src.split('/').pop()),
        edges: ['.header-main', '.hero-banner', '.product-row', '.footer-top'].map(s => rect(s).left),
        overflow: document.documentElement.scrollWidth - innerWidth,
        controls: rect('.catalog-trigger').height - rect('.site-search').height,
        centered: (rect('.brand-home').left + rect('.brand-home').right - innerWidth) / 2,
      };
    });
    expect(grid.marks).toEqual([mark, 'variant-08-on-dark.svg']);
    expect(grid.edges).toEqual([margin, margin, margin, margin]);
    expect(grid.overflow).toBe(0);
    if (mobile) expect(Math.abs(grid.centered)).toBeLessThan(1);
    else if(width>=992) expect(grid.controls).toBe(0);
  }
});

test('category shortcuts have complete rows and the product gallery has one cover', async ({page}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('./');
  await page.locator('.quick-grid a').first().waitFor();
  for (const width of mobile ? [320, 390, 600] : [768, 999, 1000, 1161, 1440]) {
    await page.setViewportSize({width,height:844});
    const rows = await page.evaluate(async () => {
      await document.fonts.ready;
      const counts: Record<string,number> = {};
      for (const el of document.querySelectorAll('.quick-grid a')) {
        const top = String(Math.round(el.getBoundingClientRect().top));
        counts[top] = (counts[top] || 0) + 1;
      }
      return Object.values(counts);
    });
    expect(rows).toEqual(width < 370 ? [2,2,2] : width < 1000 ? [3,3] : [6]);
  }
  await page.goto('?product=FN4191001-000-WOM');
  await expect(page.locator('.product-photo')).toHaveAttribute('href', /^https:\/\/goodsports.by\//);
  await expect(page.locator('.product-thumbs button')).toHaveCount(10);
  const gallery = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const image = rect('.product-photo'), save = rect('.product-save'), share = rect('.product-share');
    return [image.height, [save,share].every(r=>r.left>=image.left && r.right<=image.right && r.top>=image.top && r.bottom<=image.bottom)];
  });
  expect(gallery[1]).toBe(true);
  if (mobile) expect(gallery[0]).toBeLessThanOrEqual(844 * 0.56 + 1);
});

test('Inter and the section link stay aligned on hover in the desktop catalog', async ({page},testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./');
  await page.locator('#catalog-trigger').click();
  await page.locator('[data-desktop-section=balls]').click();
  await page.evaluate(()=>document.fonts.ready);
  const link = page.locator('#open-section');
  await expect(link).toHaveText('Весь раздел');
  await expect(link).toHaveAttribute('href','?catalog-section=balls');
  await expect(page.locator('#desktop-catalog-title')).toHaveCSS('font-family',/^Inter/);
  const underline = () => link.locator('span').evaluate(s => new DOMMatrix(getComputedStyle(s,'::after').transform).a);
  await expect(link).toHaveCSS('color','rgb(96, 96, 96)');
  await expect.poll(underline).toBe(0);
  const box = await link.boundingBox();
  await link.hover();
  await expect(link).toHaveCSS('color','rgb(25, 27, 29)');
  await expect.poll(underline).toBe(1);
  expect(await link.boundingBox()).toEqual(box);
  await link.click();
  await expect(page.locator('#main h1')).toHaveText('Мячи');
});

test('section links share typography, chevron and underline across catalogs', async ({page},testInfo) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./');
  const sample = page.locator('.home-sections .section-head a').first();
  const style = (node: Element) => {
    const css = getComputedStyle(node);
    return [css.color, css.fontSize, css.fontWeight, getComputedStyle(node,'::after').maskImage];
  };
  const expected = await sample.evaluate(style);
  expect(expected.slice(0,3)).toEqual(['rgb(96, 96, 96)','13px','500']);
  expect(expected[3]).not.toBe('none');
  if (testInfo.project.name === 'mobile') {
    await page.locator('[data-mobile-catalog]').tap();
    await page.locator('[data-select-section=kids]').tap();
    const link = page.locator('#catalog-content .tree-section-intro .tree-all');
    await expect(link).toHaveText('Весь раздел');
    expect(await link.evaluate(style)).toEqual(expected);
    await link.tap();
  } else {
    await page.locator('[data-tree-section=kids]').hover();
    const link = page.locator('.browse-heading .tree-all');
    await expect(link).toBeVisible();
    expect(await link.evaluate(style)).toEqual(expected);
    expect(await page.locator('#browse-panel .tree-group .tree-all').first().evaluate(style)).toEqual(expected);
    const box = await link.boundingBox();
    await link.hover();
    await expect(link).toHaveCSS('color','rgb(25, 27, 29)');
    expect(await link.locator('span').evaluate(s => new DOMMatrix(getComputedStyle(s,'::after').transform).a)).toBe(1);
    expect(await link.boundingBox()).toEqual(box);
    await link.click();
    expect(await page.locator('.gs-groups .gs-all').first().evaluate(style)).toEqual(expected);
  }
  await expect(page.locator('#main h1')).toHaveText('Детям');
});

test('desktop catalog stays centered and the section link follows its heading', async ({page},testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('./');
  await page.locator('#catalog-trigger').click();
  for (const [width,height] of [[1440,960],[1000,720],[768,660]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    const dialog = page.locator('#catalog-dialog');
    const box = (await dialog.boundingBox())!;
    const link = dialog.locator('#open-section');
    const close = dialog.locator('.close-catalog');
    const anchor = await close.boundingBox();
    expect(Math.abs(2*box.x+box.width-width)).toBeLessThan(2);
    expect(Math.abs(2*box.y+box.height-height)).toBeLessThan(2);
    for(const tab of await dialog.locator('.catalog-tab').all()){
      await tab.click();
      await expect(link).toHaveAttribute('href','?catalog-section='+await tab.getAttribute('data-desktop-section'));
      expect(await dialog.boundingBox()).toEqual(box);
      expect(await close.boundingBox()).toEqual(anchor);
      const heading = (await dialog.locator('#desktop-catalog-title').boundingBox())!;
      const action = (await link.boundingBox())!;
      expect(action.x - (heading.x + heading.width)).toBeCloseTo(12, 0);
      expect(Math.abs(heading.y + heading.height/2 - action.y - action.height/2)).toBeLessThan(1);
      expect(action.x + action.width).toBeLessThan(anchor!.x);
    }
    await expect(dialog.locator('.tree-unavailable')).toHaveCount(0);
    await expect(dialog.locator('.catalog-quick a').last()).toBeInViewport();
  }
});

test('group shortcuts expand, collapse and navigate, and model fit filters survive refresh',async ({page},testInfo)=>{
  const mobile = testInfo.project.name==='mobile';
  await page.goto('?catalog-group=adults-0');
  const nav = page.locator(mobile?'.group-shortcuts':'.gs-types');
  await expect(nav.locator('a:visible')).toHaveCount(mobile?5:8);
  await nav.getByRole('button',{name:mobile?'Ещё 7':'Ещё 5'}).click();
  await expect(nav.locator('a:visible')).toHaveCount(mobile?12:13);
  await nav.getByRole('button',{name:'Свернуть'}).click();
  await expect(nav.locator('a:visible')).toHaveCount(mobile?5:8);
  await page.goto('?catalog-group=adults-1');
  await page.getByRole('link',{name:'Лонгсливы',exact:true}).first().click();
  const products = page.locator('.product-grid .card');
  await expect(products).toHaveCount(16);
  await expect(page.locator('[data-fit] span')).toHaveText(['Все','Мужское','Женское','Унисекс']);
  await expect(page.locator('[data-fit] svg')).toHaveCount(4);
  await expect(page.locator('[data-fit=men]')).toBeDisabled();
  await page.locator('[data-fit=women]').click();
  await page.reload();
  await expect(page.locator('[data-fit=women]')).toHaveAttribute('aria-pressed','true');
  await expect(products).toHaveCount(5);
  await expect(products.getByText('Женский',{exact:true})).toHaveCount(5);
  await page.locator('[data-fit=unisex]').click();
  await expect(products).toHaveCount(11);
  await expect(products.getByText('Унисекс',{exact:true})).toHaveCount(11);
  await page.locator('[data-fit=""]').click();
  await expect(products).toHaveCount(16);
});

test('home previews, shoe filters, logo destinations and support', async ({page},testInfo) => {
  await page.goto('./');
  const previews = page.locator('[data-home-row]');
  for (const row of await previews.all()) {
    await expect(row.locator('.card:visible')).toHaveCount(testInfo.project.name === 'mobile' ? 4 : 5);
    expect(await row.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  }
  const stories = page.locator('.home-promo .story');
  await expect(stories).toHaveCount(3);
  await expect(stories.first().locator('a')).toHaveAttribute('href','?category=futzalki');
  await expect(stories.nth(1).locator('a')).toHaveAttribute('href','https://goodsports.by/info/dileram');
  await expect(stories.last().locator('a')).toHaveText(['Командам','Дилерам']);
  await expect(page.locator('.site-footer .customer-help a')).toHaveCount(3);
  await expect(page.getByRole('heading',{name:'Покупателям'})).toHaveCount(1);
  await expect(page.locator('.brand-marks img')).toHaveCount(6);
  await expect(page.locator('.equipment-group')).toHaveCount(6);
  for (const group of await page.locator('.equipment-group').all()) {
    await group.locator('summary').click();
    await expect(group.locator('.equipment-all')).toBeVisible();
    await group.locator('summary').click();
  }
  const links = await page.locator('.brand-marks a, [data-pitch], .section-head a:is([href="?section=new"],[href="?section=hits"])').evaluateAll(nodes =>
    nodes.map(el => el.getAttribute('href')!));
  expect(links).toHaveLength(12);
  for (const link of links) {
    await page.goto(link, {waitUntil:'domcontentloaded'});
    const items = page.locator('.product-grid .card');
    await expect(items.first()).toBeVisible();
    const params = new URLSearchParams(link);
    if (params.has('brand')) await expect(items.first().locator('.card-brand')).toHaveText(params.get('brand')!);
    if (params.has('sole')) await expect(page.locator('.page-description')).toContainText('Подошва ' + params.get('sole'));
    if (params.get('section') === 'new') {
      const expected = await page.evaluate(() => (window as any).GS_STORE.home.new as string[]);
      const present = await items.locator('[data-save]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-save')));
      expect(present).toEqual(expect.arrayContaining([...expected,'8461ZB3243-405','8461ZB3243-600']));
    }
    if (params.get('section') === 'hits') await expect(items).toHaveCount(5);
  }
});

test('legacy knee pad links keep both paths and following bookmarks intact', async ({page},testInfo) => {
  for (const [group, index] of [['accessories-2',5],['recovery-2',2]] as const) {
    await page.goto('?category=nakolenniki&catalog-path='+group+':'+index);
    await expect(page.locator('h1')).toHaveText('Бандажи и наколенники');
    await expect(page.locator('.assortment-link a')).toHaveAttribute('href','https://goodsports.by/bandazhi');
    await expect(page.locator('.product-grid .card-title').first()).toContainText('Наколенники');
    await page.goto('?catalog-group='+group);
    const more = page.locator('[aria-controls=extra-categories]');
    if (await more.count()) await more.click();
    const target = testInfo.project.name==='desktop' && group==='accessories-2' ? 'accessories-protection%3A3' : group+'%3A'+(index+1);
    await expect(page.locator(':is(.group-shortcuts, .gs-types) a').filter({hasText:'Тейпы'})).toHaveAttribute('href',new RegExp(target));
    await page.goto('?category=teipy&catalog-path='+group+':'+(index+1));
    await expect(page.locator('h1')).toHaveText('Тейпы');
  }
  await page.goto('?category=dzhinsy');
  await expect(page.locator('.empty-state')).toContainText('Нет товаров');
  await expect(page.locator('.product-grid .card')).toHaveCount(0);
});

test('adult plus sizes begin at 8XL and stock stays distinct from requests', async ({page},testInfo) => {
  await page.goto('./');
  const mobile = testInfo.project.name==='mobile';
  if(mobile){
    await page.locator('[data-mobile-catalog]').click();
    await page.locator('[data-select-section=adults]').click();
    await page.locator('[data-select-group=adults-plus]').click();
  } else {
    await page.locator('.browse-item button').first().hover();
    await expect(page.locator('#browse-panel .size-choice')).toHaveCount(9);
    await page.keyboard.press('Escape');
    await page.locator('#catalog-trigger').click();
  }
  const sizes=page.locator('#catalog-dialog .size-choice:visible');
  await expect(sizes).toHaveCount(9);
  await expect(sizes.first()).toHaveText('8XL');
  await sizes.last().click();
  await expect(page.locator('.size-links [aria-current]')).toHaveText('16XL');
  await expect(page.locator('.size-source a')).toHaveAttribute('href','https://goodsports.by/vetrovki/filter?sizes=127');
  await expect(page.locator('.card-title')).toContainText('Storm Black');
  await page.locator('.card-cart').first().click();
  await expect(page.locator('#basket fieldset [aria-pressed=true]')).toHaveText('16XL');
  await page.keyboard.press('Escape');
  await page.locator('.card-title').first().click();
  await expect(page.locator('.product-sizes [aria-pressed=true]')).toHaveText('16XL');
  await page.goto('?catalog-group=adults-plus&size=14XL');
  await expect(page.locator('.size-source a[href*="shorty"]')).toHaveAttribute('href','https://goodsports.by/shorty/filter?sizes=125');
  await expect(page.locator('.card-title').filter({hasText:'Шорты'})).toHaveCount(0);
});

test('full catalog includes the store’s standalone links outside the hover groups', async ({page}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('./');
  await page.locator(mobile ? '[data-mobile-catalog]' : '#catalog-trigger').click();
  const links = page.locator(mobile ? '.tree-quick' : '.catalog-direct');
  await expect(links.getByText('Нанесение', {exact:true})).toHaveAttribute('href', 'https://goodsports.by/nanesenie');
  await expect(links.getByText('Спортивное питание', {exact:true})).toHaveAttribute('href', 'https://goodsports.by/sportivnoe-pitanie');
});

test('product badges follow the SKU through catalog grids and favourites', async ({page}) => {
  for (const [section, label] of [['new','Новинка'],['hits','Хит продаж']]) {
    await page.goto('?section='+section);
    const cards = page.locator('#product-list .card');
    await expect(cards.first().locator('.card-badge')).toHaveText(label);
    expect(await cards.locator('.card-badge').count()).toEqual(await cards.count());
    await cards.first().locator('.favorite').click();
    const id = await cards.first().locator('.favorite').getAttribute('data-save');
    await page.goto('?section=all');
    await expect(page.locator('.card').filter({has:page.locator('[data-save="'+id+'"]')}).locator('.card-badge')).toHaveText(label);
    await page.goto('?saved=1');
    await expect(page.locator('.card').filter({has:page.locator('[data-save="'+id+'"]')}).locator('.card-badge')).toHaveText(label);
  }
});

test('18C keeps the status below the photo and the basket in its lower right corner', async ({page}) => {
  for (const route of ['./','?section=new','?category=vetrovki']) {
    await page.goto(route);
    const card = page.locator('.card:visible').filter({has:page.locator('.card-badge')}).first();
    await expect(card).toBeVisible();
    const photo = (await card.locator('.card-image').boundingBox())!;
    const label = (await card.locator('.card-badge').boundingBox())!;
    const cart = (await card.locator('.card-cart').boundingBox())!;
    const price = (await card.locator('.card-price').boundingBox())!;
    expect(label.y).toBeGreaterThan(photo.y+photo.height);
    expect(price.y).toBeGreaterThanOrEqual(label.y+label.height-1);
    expect(cart.width).toEqual(cart.height);
    for(const inset of [photo.x+photo.width-cart.x-cart.width,photo.y+photo.height-cart.y-cart.height]){
      expect(inset).toBeGreaterThan(4);
      expect(inset).toBeLessThan(12);
    }
    await card.locator('.card-cart').click();
    await expect(page.locator('#basket')).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('New arrivals is a direct link in the strip and a single marked shortcut in each catalog', async ({page},testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('./');
  if (!mobile) {
    const link = page.locator('#browse-items li:first-child a');
    const adults = page.locator('[data-tree-section=adults]');
    const panel = page.locator('#browse-panel');
    await expect(link).toHaveText('Новинки');
    await adults.hover();
    await expect(panel).toBeVisible();
    await link.hover();
    await expect(panel).toBeHidden();
    await link.press('ArrowRight');
    await expect(adults).toBeFocused();
    await adults.press('ArrowDown');
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await adults.press('Home');
    await expect(link).toBeFocused();
    await link.press('Enter');
    await expect(link).toHaveAttribute('aria-current','page');
  }
  await page.locator(mobile ? '[data-mobile-catalog]' : '#catalog-trigger').click();
  const shortcut = page.locator('#catalog-dialog').getByRole('link',{name:'Новинки',exact:true});
  await expect(shortcut).toHaveCount(1);
  await expect(shortcut.locator('.new-mark')).toHaveText('NEW');
  await expect(shortcut).toBeInViewport();
  await shortcut.click();
  await expect(page).toHaveURL(/\?section=new$/);
  await expect(page.locator('h1')).toHaveText('Новинки');
  await expect(page.locator('#product-list .card').first()).toBeVisible();
});

test('shoe sizes from 48 and links after the quick catalog lists', async ({page},testInfo) => {
  await page.goto('./');
  const mobile = testInfo.project.name === 'mobile';
  if (mobile) {
    await page.locator('[data-mobile-catalog]').click();
    await page.locator('[data-select-section=shoes]').click();
    await page.locator('[data-select-group=shoes-sizes]').click();
    await page.locator('#catalog-content a[href="?catalog-group=shoes-plus"]').click();
  } else {
    await page.locator('[data-tree-section=shoes]').hover();
    await expect(page.locator('#browse-panel .tree-group .browse-links + .tree-all:last-child')).toHaveCount(5);
  }
  const sizes = page.locator(mobile ? '.size-links a:not(:first-child)' : '#browse-panel .size-choice');
  await expect(sizes).toHaveText(['48','48,5','49','49,5','50','50,5','51','52']);
  await sizes.nth(5).click();
  await page.reload();
  await expect(page.locator('.size-links [aria-current]')).toHaveText('50,5');
  await expect(page.locator('.size-source a')).toHaveAttribute('href','https://goodsports.by/basketbolnye-krossovki/filter?sizes=188');
  await page.locator('.card-cart').first().click();
  await expect(page.locator('#basket fieldset [aria-pressed=true]')).toHaveText('50,5');
  await page.keyboard.press('Escape');
  await page.locator('.size-links a').first().click();
  await expect(page.locator('.size-links [aria-current]')).toHaveText('Все');
  await expect(page.locator('.size-links a')).toHaveCount(9);
});

test('catalog tiles show all immediate groups in menu order on the storefront and in templates', async ({page},testInfo)=>{
  const plan=JSON.parse((await import('node:fs')).readFileSync(new URL('../src/full-catalog.json',import.meta.url),'utf8'));
  const widths=testInfo.project.name==='mobile' ? [320,390,540] : [768,1200,1440];
  for (const route of ['?catalog=all','?templates=1']) {
    await page.goto(route);
    const tiles = page.locator('.gs-section');
    await expect(tiles).toHaveCount(plan.length);
    await expect(tiles.locator('h2')).toHaveText(plan.map((s:{name:string})=>s.name));
    for (const [i,s] of plan.entries()) {
      const links = tiles.nth(i).locator(':scope > div > a');
      await expect(links).toHaveText(s.groups.map((g:{name:string})=>g.name));
      const destinations = await links.evaluateAll(nodes => nodes.map(node => {
        const params = new URL((node as HTMLAnchorElement).href).searchParams;
        return params.get('catalog-group') || params.get('collection') || params.get('category');
      }));
      expect(destinations).toEqual(s.groups.map((g:{id:string,collection?:string,direct?:string})=>g.collection || g.direct || g.id));
    }
    await page.evaluate(()=>document.fonts.ready);
    for(const width of widths) {
      await page.setViewportSize({width,height:900});
      expect(await tiles.evaluateAll(nodes=>nodes.every(node=>{
        const tile=node.getBoundingClientRect();
        return tile.right<=innerWidth && [...node.querySelectorAll(':scope > div > a')].every(link=>{
          const rect=link.getBoundingClientRect();
          return rect.width>0 && rect.right<=tile.right && rect.bottom<=tile.bottom && link.scrollWidth<=link.clientWidth+1;
        });
      }))).toBe(true);
    }
    await tiles.first().getByRole('link',{name:'Большие размеры',exact:true}).click();
    await expect(page.locator('h1')).toHaveText('Большие размеры');
  }
});

test('full catalog uses featured leaves, preserving all the links in the directory', async ({page},testInfo) => {
  test.setTimeout(100000);
  const plan=JSON.parse((await import('node:fs')).readFileSync(new URL('../src/full-catalog.json',import.meta.url),'utf8'));
  const mobile=testInfo.project.name==='mobile';
  await page.goto('./');
  await page.locator(mobile?'[data-mobile-catalog]':'#catalog-trigger').click();
  const thumbnails = page.locator(mobile ? '[data-select-section] img' : '[data-desktop-section] img');
  await expect(thumbnails).toHaveCount(plan.length);
  const pictures = await thumbnails.evaluateAll(nodes => Promise.all(nodes.map(async node => {
    const img = node as HTMLImageElement;
    await img.decode();
    return img.getAttribute('src');
  })));
  expect(pictures).toEqual(plan.map(({id}:{id:string})=>
    'media/templates/menu/'+(['adults','kids','sports'].includes(id)?'objects/':'')+id+'.webp'));
  for (const section of plan) {
    await page.locator((mobile?'[data-select-section=':'[data-desktop-section=')+section.id+']').click();
    const area=page.locator(mobile?'#catalog-content':'#desktop-catalog-content');
    await expect(area.locator(mobile?'.tree-group-row':'.catalog-group')).toHaveCount(section.groups.length);
    for(const [index,g] of section.groups.entries()){
      if(g.sizes) continue;
      const highlighted=g.leaves.filter((l:{featured?:boolean})=>l.featured);
      const names=(highlighted.length ? highlighted : g.leaves.slice(0,g.previewLimit ?? 7)).map((l:{name:string})=>l.name);
      if(section.id==='clothing') expect(names).toHaveLength([9,6,8,3,6,7,3][index]);
      if(mobile){
        const row=area.locator('.tree-group-row').nth(index);
        if(!names.length){await expect(row).toHaveAttribute('href',/^\?/);continue;}
        await row.click();
        await expect(area.locator('.tree-leaf')).toHaveText(names);
        await page.locator('#catalog-back').click();
      }else{
        await expect(area.locator('[data-group="'+g.id+'"] .tree-leaf')).toHaveText(names);
      }
    }
    if(mobile)await page.locator('#catalog-back').click();
  }
  await page.goto('?catalog=all');
  await expect(page.locator('.gs-section')).toHaveCount(plan.length);
  await expect(page.locator('.full-directory,.gs-review')).toHaveCount(0);
  await page.getByRole('link',{name:'Полная карта каталога',exact:true}).click();
  await expect(page).toHaveURL(/catalog=map/);
  await expect(page.locator('h1')).toHaveText('Полная карта каталога');
  await expect(page.locator('.directory-groups details')).toHaveCount(70);
  await expect(page.locator('.tree-unavailable')).toHaveCount(0);
  await page.goto('?catalog-group=adults-apparel');
  await expect(page.locator(':is(.group-shortcuts, .gs-types) a')).toHaveCount(25);
  await expect(page.locator(':is(.group-shortcuts, .gs-types) a').filter({hasText:'Лонгсливы'})).toBeVisible();
});

test('accessory switch, team, children and custom collections',async({page},testInfo)=>{
  const mobile=testInfo.project.name==='mobile';
  await page.goto('?menu=kids');
  if(mobile)await page.locator('[data-select-group=kids-accessories]').click();
  await page.locator('[data-switch=accessories]').click();
  if(mobile){
    await expect(page.locator('#catalog-title')).toHaveText('Аксессуары');
    await page.locator('#catalog-back').click();
    await expect(page.locator('#tree-path')).toHaveText('Детям');
  } else {
    await expect(page.locator('[data-desktop-section=accessories]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#desktop-catalog-content .catalog-link')).toHaveCount(38);
  }
  for(const name of ['kids-football','kids-futsal','kids-basketball','kids-volleyball','kids-wrestling','kids-pe','team','kids-team','kelme-custom','basketball']){
    await page.goto('?collection='+name);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.product-grid .card').first()).toBeVisible();
  }
});

test('age stays scoped from a catalog group through the boots listing', async ({page}) => {
  await page.goto('?catalog-group=adults-form');
  const titles = page.locator('#product-list .card-title');
  await expect(titles.first()).toBeVisible();
  expect((await titles.allTextContents()).join(' ')).not.toMatch(/детск|юниор|\bkids?\b/i);
  await page.goto('?catalog-group=kids-shoes');
  await page.locator(':is(.group-shortcuts, .gs-types) a').filter({hasText:/^Бутсы$/}).click();
  await page.reload();
  await expect(titles.first()).toContainText(/детск|kid/i);
  expect((await titles.allTextContents()).join(' ')).not.toMatch(/мужск|женск|взросл/i);
});

test('badminton and basketball keep their own assortment when drilling down', async ({page}) => {
  await page.goto('?catalog-group=sports-badminton');
  const links=page.locator(':is(.group-shortcuts, .gs-types) a');
  await expect(links).toHaveText(['Кроссовки для бадминтона','Ракетки для бадминтона','Аксессуары для бадминтона']);
  const titles=page.locator('#product-list .card-title');
  await expect(titles.first()).toBeVisible();
  expect((await titles.allTextContents()).join(' ')).not.toMatch(/волейбол|гандбол/i);
  await links.first().click();
  await expect(page.locator('h1')).toHaveText('Кроссовки для бадминтона');
  await expect(titles).toHaveCount(20);
  await expect(titles.first()).toContainText('Кроссовки для бадминтона Edge White');
  await titles.first().click();
  await expect(page.locator('h1')).toContainText('Кроссовки для бадминтона Edge White');
  await expect(page.locator('#product-specs')).toContainText('Волейбол, Гандбол, Бадминтон');
  await page.goto('?category=universalnye%2Fkrossovki-dlya-gandbola');
  await expect(titles).toHaveCount(22);
  await expect(titles.first()).toContainText('Кроссовки для гандбола Edge White');
  await page.goto('?collection=basketball');
  await expect(titles.first()).toBeVisible();
  await page.locator('.collection-links a').filter({hasText:'Тактические доски'}).click();
  await page.reload();
  await expect(page.locator('.catalog-pending')).toContainText('Пока нет моделей');
  await expect(titles).toHaveCount(0);
  await page.goto('?category=takticheskie-doski');
  await expect(titles.first()).toBeVisible();
});

test('four fit tabs fit narrow screens and keep unisex in direct links',async ({page},testInfo)=>{
  const widths = testInfo.project.name === 'mobile' ? [320,390,412,580] : [761,768,920,1440];
  for (const width of widths) {
    await page.setViewportSize({width,height:860});
    await page.goto('?catalog-group=adults-form&fit=unisex');
    await expect(page.locator('[data-fit=unisex]')).toHaveAttribute('aria-pressed','true');
    await page.evaluate(()=>document.fonts.ready);
    const tabs = page.locator('.fit-filter button');
    await expect(tabs).toHaveCount(4);
    expect(await tabs.evaluateAll(items=>items.every((item,i)=>{
      const rect = item.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && item.scrollWidth <= item.clientWidth + 1 &&
        (!i || items[i-1].getBoundingClientRect().right <= rect.left);
    }))).toBe(true);
    await page.locator('[data-fit=""]').click();
    await expect(page).not.toHaveURL(/fit=/);
  }
});

test('adult category filters separate unisex, keep the selected tab and follow brand changes', async ({page},testInfo) => {
  await page.goto('?catalog-group=adults-shoes');
  await expect(page.locator('.fit-filter')).toHaveCount(1);
  if (testInfo.project.name==='desktop') await page.locator('.gs-toggle').click();
  await page.locator(':is(.group-shortcuts, .gs-types) a').filter({hasText:/^Кроссовки для тенниса$/}).click();
  const women = page.locator('[data-fit=women]');
  const men = page.locator('[data-fit=men]');
  const tags = page.locator('#product-list .card-fit');
  const unisex = page.locator('[data-fit=unisex]');
  await expect(page.locator('[data-fit=""]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-fit] small')).toHaveText(['16','10','5','1']);
  await men.click();
  await expect(tags).toHaveCount(10);
  expect(await tags.allTextContents()).toEqual(Array(10).fill('Мужской'));
  const skus = () => page.locator('#product-list [data-save]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-save')));
  const maleSkus = await skus();
  await women.click();
  await expect(tags).toHaveText(Array(5).fill('Женский'));
  const femaleSkus = await skus();
  await unisex.click();
  await expect(tags).toHaveText(['Унисекс']);
  expect(new Set([...maleSkus,...femaleSkus,...await skus()]).size).toBe(16);
  await page.locator('#product-list .card').filter({hasText:'Унисекс'}).locator('.card-title').click();
  await expect(page.locator('dl dd').filter({hasText:/^Унисекс$/}).first()).toBeVisible();
  await expect(page.locator('.product-back')).toHaveAttribute('href',/fit=unisex/);
  if (testInfo.project.name === 'mobile') await page.locator('.product-back').click();
  else await page.locator('.product-trail .breadcrumb').getByRole('link',{name:'Кроссовки для тенниса'}).click();
  await expect(unisex).toHaveAttribute('aria-pressed','true');
  await page.locator('#brand-filter').selectOption({index:1});
  await expect(page.locator('#product-list .card').first()).toBeVisible();
  await expect(page.locator('[data-fit][aria-pressed=true]:disabled')).toHaveCount(0);
  await page.goto('?catalog-group=kids-shoes');
  await page.locator(':is(.group-shortcuts, .gs-types) a').filter({hasText:/^Бутсы$/}).click();
  await expect(page.locator('.fit-filter')).toHaveCount(0);
});

test('sports retain four separate groups and old bookmarks open the full section', async ({page})=>{
  await page.goto('?catalog-group=sports-racket');
  await expect(page).toHaveURL(/catalog-section=sports/);
  await expect(page.locator('h1')).toHaveText('Виды спорта');
  await expect(page.getByText('Ракеточные виды спорта',{exact:true})).toHaveCount(0);
  for (const name of ['Бадминтон','Теннис','Падел','Настольный теннис']) {
    await expect(page.locator('.tree-landing-group h2, .gs-groups h2').getByText(name,{exact:true})).toHaveCount(1);
  }
});

test('upcoming categories have local routes and preserve the group when reopened', async ({page}) => {
  test.setTimeout(90000);
  const hats = 'Головные уборы и аксессуары к одежде';
  for (const [group, heading, name] of [
    ['shoes-everyday','Повседневная обувь','Кеды'],
    ['accessories-seasonal',hats,'Ремни'],
    ['clothing-tops','Верх','Рубашки и блузки'],
    ['clothing-tops','Верх','Свитеры'],
    ['clothing-outerwear','Верхняя одежда','Джинсовые куртки'],
  ]) {
    await page.goto('?catalog-group='+group);
    await expect(page.locator('h1')).toHaveText(heading);
    const links=page.locator(':is(.group-shortcuts, .gs-types) a');
    if (group==='accessories-seasonal') {
      const names=await links.allTextContents();
      expect(names[names.indexOf('Солнцезащитные очки')+1]).toBe('Ремни');
    }
    const extra = page.locator('#gs-extra-types a').filter({hasText:name});
    if (await extra.count()) await page.locator('.gs-toggle').click();
    const link=page.locator(':is(.group-shortcuts, .gs-types)').getByRole('link',{name,exact:true});
    await expect(link).toHaveAttribute('href',/^\?category=/);
    await expect(link).not.toHaveAttribute('data-store-url');
    await link.click();
    await page.reload();
    await expect(page.locator('h1')).toHaveText(name);
    await expect(page.locator('.catalog-pending span')).toHaveText('Пока нет моделей');
    await expect(page.locator('.catalog-pending a')).toHaveAttribute('href','?catalog-group='+group);
    await expect(page.locator('.assortment-link, #product-list .card')).toHaveCount(0);
  }
  await page.goto('?q='+encodeURIComponent('Ремни'));
  await page.locator('.category-links').getByRole('link',{name:'Ремни',exact:true}).click();
  await expect(page.locator('.breadcrumb')).toContainText(hats);
});

test('catalog templates open only from the copyright and preserve the preview path', async ({page},testInfo)=>{
  test.setTimeout(90000);
  await page.goto('./');
  await expect(page.locator('.gs-review')).toHaveCount(0);
  const entry = page.getByRole('link',{name:'Шаблоны каталога'});
  await expect(entry).toHaveText('©');
  await entry.click();
  await expect(page.locator('.gs-sections h2')).toHaveCount(11);
  const portraits = await page.locator('.gs-lead img').evaluateAll(images => Promise.all(
    images.map(async image => {
      await (image as HTMLImageElement).decode();
      return image.getAttribute('src');
    })
  ));
  expect(portraits).toEqual(['adults','kids','sports'].map(id=>'media/templates/studio/'+id+'.webp'));
  await page.locator('.gs-sections h2').getByText('Взрослым').click();
  await expect(page.locator('.gs-groups h2')).toHaveCount(6);
  await page.locator('.gs-groups h2').getByText('Одежда',{exact:true}).click();
  await expect(page.locator('.gs-items .card')).toHaveCount(12);
  await page.locator('.gs-items .card img').evaluateAll(async images=>{
    await Promise.all(images.map(async element=>{
      const img = element as HTMLImageElement;
      img.loading='eager';
      await img.decode();
    }));
  });
  const toggle = page.locator('.gs-toggle');
  await expect(toggle).toHaveAccessibleName('Ещё 17');
  await toggle.click();
  await expect(toggle).toHaveAccessibleName('Свернуть');
  await expect(page.locator('.gs-types .tree-leaf:visible')).toHaveCount(25);
  const last = page.locator('#gs-extra-types a').last();
  expect((await toggle.boundingBox())!.y).toBeGreaterThanOrEqual(
    await last.evaluate(link=>Math.floor(link.getBoundingClientRect().bottom))
  );
  await toggle.click();
  await expect(page.locator('.gs-types .tree-leaf:visible')).toHaveCount(8);
  await toggle.press('Enter');
  await expect(page.locator('#gs-extra-types a').first()).toBeFocused();
  await expect(page.locator('.gs-types').getByText('Толстовки')).toBeVisible();
  await page.locator('[data-fit=men]').click();
  await expect(page.locator('[data-fit=men]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-fit=""]').click();
  await page.locator('.gs-items .card-image').first().click();
  if(testInfo.project.name==='mobile') await page.locator('.product-back').click();
  else await page.locator('.product-trail').getByText('Одежда',{exact:true}).click();
  await expect(page.locator('h1')).toHaveText('Одежда');
  await page.locator('.gs-clean').click();
  await page.reload();
  await expect(page.locator('.gs-review')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveText('Одежда');
  await page.locator('.breadcrumb').getByText('Взрослым').click();
  await expect(page.locator('.gs-review')).toHaveCount(0);
  await page.getByRole('link',{name:'Вернуть панель шаблонов'}).click();
  await page.locator('.gs-review a').first().click();
  await expect(page.locator('h1')).toHaveText('Каталог');
});

test('desktop groups share the template layout through menu and breadcrumb navigation', async ({page},testInfo)=>{
  test.skip(testInfo.project.name==='mobile');
  await page.goto('?menu=adults');
  await page.locator('#desktop-catalog-content a[href="?catalog-group=adults-form"]').first().click();
  const nav = page.locator('.gs-types');
  const snapshot = async () => {
    await expect(page.locator('.gs-items .card')).toHaveCount(12);
    return {
      links: await nav.locator('.tree-leaf').allTextContents(),
      products: await page.locator('.gs-items [data-save]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-save'))),
      filters: await page.locator('.fit-filter button').allTextContents(),
      count: await page.locator('#product-count').textContent()
    };
  };
  const expected = await snapshot();
  expect(expected.filters).toHaveLength(4);
  await expect(page.locator('.gs-review')).toHaveCount(0);
  await page.goto('?catalog-group=adults-0');
  expect(await snapshot()).toEqual(expected);
  await nav.getByText('Футбольная форма',{exact:true}).click();
  await page.locator('.breadcrumb').getByText('Спортивная форма',{exact:true}).click();
  expect(await snapshot()).toEqual(expected);
  await page.goto('?templates=1&catalog-section=adults');
  await page.locator('.gs-groups h2').getByText('Спортивная форма',{exact:true}).click();
  expect(await snapshot()).toEqual(expected);
  await page.reload();
  await expect(nav).toBeVisible();
  await page.evaluate(()=>window.scrollTo({top:550,behavior:'instant'}));
  await expect.poll(async()=> (await nav.boundingBox())?.y).toBeCloseTo(page.viewportSize()!.height * 0.1,0);
  await page.goto('?catalog-group=adults-apparel');
  await page.setViewportSize({width:1280,height:600});
  await page.locator('.gs-toggle').click();
  expect(await nav.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
  await nav.getByText('Свернуть').scrollIntoViewIfNeeded();
  await expect(nav.getByText('Свернуть')).toBeInViewport();
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  expect(await nav.evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
    await page.locator('.site-footer').evaluate(el=>el.getBoundingClientRect().top)
  );
});

test('desktop catalog, department and all-products links have distinct destinations',async ({page},testInfo)=>{
  test.skip(testInfo.project.name==='mobile');
  test.setTimeout(90000);
  await page.goto('./');
  await expect(page.locator('#hero-action')).toHaveAttribute('href','?catalog=all');
  await page.locator('#catalog-trigger').click();
  await page.locator('#open-section').click();
  await expect(page.locator('.gs-groups h2')).toHaveCount(6);
  await expect(page.locator('.tree-landing-grid,.gs-review,.results-layout')).toHaveCount(0);
  await page.locator('.gs-groups h2').getByText('Спортивная форма',{exact:true}).click();
  await expect(page.locator('.gs-types')).toBeVisible();
  await page.locator('.breadcrumb').getByText('Взрослым',{exact:true}).click();
  await page.reload();
  await expect(page.locator('.gs-groups h2')).toHaveCount(6);
  await page.locator('.breadcrumb').getByText('Каталог',{exact:true}).click();
  await expect(page.locator('.gs-section')).toHaveCount(11);
  await expect(page.locator('.gs-sections a[href*="templates"]')).toHaveCount(0);
  await page.locator('.gs-sections h2').getByText('Детям',{exact:true}).click();
  await page.locator('.gs-heading .gs-all').click();
  await expect(page.locator('h1')).toHaveText('Все товары');
  await expect(page.locator('.breadcrumb')).toContainText('Детям');
  await expect(page.locator('.gs-items .card').first()).toBeVisible();
  await page.goto('?section=all');
  await expect(page.locator('h1')).toHaveText('Все товары');
  await expect(page.locator('.gs-types .tree-leaf')).toHaveCount(11);
  for (const route of ['?category=category%2Fodezhda','?section=clothing','?catalog-section=clothing']){
    await page.goto(route);
    await expect(page.locator('h1')).toHaveText('Одежда');
    await expect(page.locator('.gs-groups h2')).toHaveCount(7);
  }
});

test('desktop header choice persists across templates and shop pages without intercepting search', async ({page},testInfo) => {
  test.skip(testInfo.project.name === 'mobile');
  await page.goto('?templates=1');
  await expect(page.locator('.gs-section')).toHaveCount(11);
  const strip = page.locator('#browse-nav');
  const input = page.locator('#site-query');
  const logo = page.locator('.brand-home img');
  await expect(strip).toBeVisible();
  await expect(logo).toHaveAttribute('src','media/logo.svg');
  await input.pressSequentially('hello');
  await expect(input).toHaveValue('hello');
  await expect(strip).toBeVisible();
  await input.blur();
  await expect(logo).toHaveAttribute('src','media/logo.svg');
  await page.keyboard.press('h');
  await expect(logo).toHaveAttribute('src','media/variant-08-on-light.svg');
  await expect(strip).toBeVisible();
  await page.locator('[data-tree-section=adults]').hover();
  await expect(page.locator('#browse-panel')).toBeVisible();
  await page.keyboard.press('h');
  await expect(strip).toBeVisible();
  await expect(page.locator('#browse-panel')).toHaveAttribute('hidden', '');
  await expect(logo).toHaveAttribute('src','media/logo.svg');
  await page.locator('#catalog-trigger').click();
  await expect(page.locator('#catalog-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('?catalog-section=adults');
  await expect(page.locator('.gs-groups h2')).toHaveCount(6);
  await expect(strip).toBeVisible();
  await page.reload();
  await expect(page.locator('.gs-groups h2')).toHaveCount(6);
  await expect(strip).toBeVisible();
  await page.setViewportSize({width:768,height:900});
  await expect(logo).toHaveAttribute('src','media/mobileLogo.svg');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  await page.setViewportSize({width:1440,height:900});
  await expect(logo).toHaveAttribute('src','media/logo.svg');
  await page.keyboard.press('Control+h');
  await expect(strip).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', {key:'р',code:'KeyH',bubbles:true})));
  await expect(strip).toBeVisible();
  await expect(logo).toHaveAttribute('src','media/variant-08-on-light.svg');
  await page.goto('?templates=clean&catalog-group=adults-form');
  await expect(page.locator('.gs-items .card').first()).toBeVisible();
  await expect(strip).toBeVisible();
});

test('desktop filters match individual sizes and persist on the category page', async ({page},testInfo)=>{
  test.skip(testInfo.project.name==='mobile');
  await page.goto('?templates=1&catalog-group=adults-form');
  const card = page.locator('#product-list .card').first();
  const geometry = () => card.evaluate(el=>{
    const {x,y,width} = el.getBoundingClientRect();
    return {x,y,width};
  });
  await expect(card).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const initial = await geometry();
  const sort = page.locator('#sort-products');
  const line = await page.locator('.fit-filter').boundingBox();
  const box = await sort.boundingBox();
  expect(box!.y-line!.y-line!.height).toBeCloseTo(10,0);
  expect(box!.height).toBe(31);
  await page.locator('.gs-types').getByText('Вратарская форма',{exact:true}).click();
  await expect(page.locator('.gs-review')).toBeVisible();
  await expect(page.locator('.gs-types [aria-current]')).toHaveText('Вратарская форма');
  await expect(card).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await geometry()).toEqual(initial);
  const count = page.locator('#product-count');
  await expect(count).toContainText('7');
  const open = async (label:string)=>page.locator('.gs-facets summary').filter({hasText:label}).click();
  await open('Размер');
  await page.locator('.gs-size label').filter({hasText:/^XL$/}).click();
  await open('Доступность');
  await page.getByLabel('В наличии',{exact:true}).check();
  await expect(page.locator('.gs-selected [data-remove]')).toHaveCount(2);
  await expect(card).toBeVisible();
  const selected = await count.textContent();
  await page.reload();
  await expect(count).toHaveText(selected!);
  await expect(page.locator('.gs-selected [data-remove]')).toHaveCount(2);
  await card.locator('.card-image').click();
  await page.locator('.product-trail .breadcrumb').getByText('Вратарская форма',{exact:true}).click();
  await expect(count).toHaveText(selected!);
  await expect(page.locator('.gs-selected [data-remove]')).toHaveCount(2);
  await page.getByLabel('Цена до').fill('1');
  await expect(page.locator('.gs-no-results')).toBeVisible();
  await page.getByRole('button',{name:'Сбросить всё'}).click();
  await expect(count).toContainText('7');
  await expect(page.locator('.gs-selected button')).toHaveCount(0);
  await page.locator('.breadcrumb').getByText('Спортивная форма').click();
  await expect(page.locator('.gs-review')).toBeVisible();
  await expect(count).toContainText('155');
});

test('stock status must match the selected size on the same product', async ({page},testInfo)=>{
  test.skip(testInfo.project.name==='mobile');
  await page.goto('?catalog-group=adults-form');
  await page.locator('.gs-types').getByText('Вратарская форма',{exact:true}).click();
  const product = page.locator('#product-list [data-save="8461ZB1243-405"]');
  await expect(product).toBeVisible();
  await page.locator('.gs-facets summary').filter({hasText:'Размер'}).click();
  await page.locator('.gs-size label').filter({hasText:/^S$/}).click();
  await page.locator('.gs-facets summary').filter({hasText:'Доступность'}).click();
  await page.getByLabel('В наличии',{exact:true}).check();
  await expect(product).toHaveCount(0);
  await page.getByRole('button',{name:'Убрать: В наличии'}).click();
  await page.getByLabel('Под заказ',{exact:true}).check();
  await expect(product).toBeVisible();
});

test('catalog sidebar stays centered while scrolling and adapts to filter height', async ({page},testInfo)=>{
  test.skip(testInfo.project.name==='mobile');
  await page.setViewportSize({width:1440,height:1100});
  await page.goto('?catalog-group=kids-0');
  await page.evaluate(()=>document.fonts.ready);
  const sidebar = page.locator('.gs-types');
  const box = () => sidebar.evaluate(el=>{
    const {top,bottom}=el.getBoundingClientRect();
    return {top,center:(top+bottom)/2,overflow:el.scrollHeight>el.clientHeight};
  });
  const centered = async (height:number) => {
    await expect.poll(async()=> (await box()).center).toBeCloseTo(height/2,0);
    expect((await box()).top).toBeGreaterThanOrEqual(height*.1-1);
  };
  await expect(sidebar).toBeVisible();
  expect((await box()).top).toBeCloseTo((await page.locator('.gs-items').boundingBox())!.y,0);
  await page.evaluate(()=>window.scrollTo({top:540,behavior:'instant'}));
  await centered(1100);
  const closed = await box();
  expect(closed.overflow).toBe(false);
  await page.locator('.gs-facets summary').filter({hasText:'Размер'}).click();
  await centered(1100);
  expect((await box()).top).toBeLessThan(closed.top);
  await page.setViewportSize({width:768,height:600});
  await centered(600);
  expect((await box()).overflow).toBe(true);
  await sidebar.evaluate(el=>el.scrollTop=el.scrollHeight);
  await expect(sidebar.locator('summary').last()).toBeInViewport();
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  expect((await sidebar.boundingBox())!.y+(await sidebar.boundingBox())!.height).toBeLessThanOrEqual(
    (await page.locator('.site-footer').boundingBox())!.y
  );
});

test('keeper kit keeps store photos, size chart, variants and complementary categories', async ({page})=>{
  await page.goto('?product=8461ZB1243-000');
  await expect(page.locator('.product-thumbs button')).toHaveCount(14);
  await expect(page.locator('#product-specs')).toContainText('Комплект (лонгслив, шорты)');
  await expect(page.locator('#product-specs')).toContainText('100% полиэстер');
  await expect(page.locator('.product-sizes button')).toHaveCount(8);
  await expect(page.locator('.product-sizes button').nth(1)).toHaveText('S');
  await expect(page.locator('.product-sizes button').nth(1)).toBeEnabled();
  await expect(page.locator('.product-sizes button').first()).toBeEnabled();
  await page.locator('.size-table-open').click();
  await expect(page.locator('.size-table-dialog table')).toContainText('Комплекты');
  await page.keyboard.press('Escape');
  await page.getByRole('tab',{name:'Оплата и доставка'}).click();
  await expect(page.locator('#product-delivery')).toContainText('бесплатно от 50 BYN');
  await expect(page.locator('#product-delivery')).toContainText('Дзержинского');
  await expect(page.locator('#product-delivery')).toContainText('Халва');
  await expect(page.locator('.product-rating')).toContainText('Отзывы (2)');
  await expect(page.locator('.product-related .category-chip')).toHaveCount(6);
  await page.locator('.kids-version').click();
  await expect(page).toHaveURL(/product=8461ZB3243-000/);
  await expect(page.locator('.kids-version')).toHaveText('Взрослый вариант');
});

test('listing, basket and detail agree on keeper sizes and new arrivals',async ({page})=>{
  await page.goto('?category=vratarskaia-forma');
  const card = (sku:string)=>page.locator('#product-list .card').filter({has:page.locator('[data-save="'+sku+'"]')});
  for (const sku of ['8461ZB3243-405','8461ZB3243-600']) {
    await expect(card(sku).locator('.card-badge')).toHaveText('Новинка');
  }
  await card('8461ZB1243-405').locator('.card-cart').click();
  const sizes=page.locator('#basket fieldset button');
  await expect(sizes).toHaveCount(8);
  await expect(sizes.nth(1)).toBeDisabled();
  await expect(sizes.nth(1)).toContainText('Под заказ');
  await sizes.first().click();
  await page.locator('#basket .basket-cta').click();
  await expect(page.locator('#basket')).toContainText('XS');
  await page.keyboard.press('Escape');
  await card('8461ZB3243-405').locator('.card-title').click();
  await expect(page.locator('.product-tag')).toHaveText('Новинка');
});

test('store availability, prices and half sizes reach product pages', async ({page})=>{
  await page.goto('?product=1041A370-107');
  await expect(page.locator('.product-price')).toHaveText('814,65 BYN');
  await page.goto('?product=2040662924885');
  await expect(page.locator('.product-price')).toHaveText('Нет в наличии');
  await expect(page.locator('.product-buy a')).toHaveText('Проверить наличие');
  await page.goto('?product=FN5051001-933');
  const sizes = page.locator('.product-sizes button');
  await expect(sizes).toHaveCount(26);
  await expect(sizes.filter({hasText:'47,5'})).toContainText('По заявке');
  expect((await sizes.allTextContents()).slice(4,7).map(s=>s.match(/^[0-9,]+/)?.[0])).toEqual(['40','40,5','41']);
  await expect(page.locator('#product-specs')).toContainText('Синтетическая кожа');
});
