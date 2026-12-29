import { createRoot, type Root } from 'react-dom/client';
import { HomeBanner, PromoBanners } from './banner';
import { ProductCards, ProductPage, type ProductPageProps } from './product';
import type { ComponentProps } from 'react';

const roots = new WeakMap<Element, Root>();

function rootFor(node: Element) {
  let root = roots.get(node);
  if (!root) {
    root = createRoot(node);
    roots.set(node, root);
  }
  return root;
}

export function mountHomeBanner(node: Element, props: ComponentProps<typeof HomeBanner>) {
  rootFor(node).render(<HomeBanner {...props} />);
}

export function mountPromoBanners(node: Element, props: ComponentProps<typeof PromoBanners>) {
  rootFor(node).render(<PromoBanners {...props} />);
}

export function mountProductCards(node: Element, props: ComponentProps<typeof ProductCards>) {
  rootFor(node).render(<ProductCards {...props} />);
}

export function unmountProductCards(node: Element) {
  roots.get(node)?.unmount();
  roots.delete(node);
}

interface ProductRouteProps extends ProductPageProps {
  complements: { href: string; label: string }[];
  related: ComponentProps<typeof ProductCards>['cards'];
}

export function mountProductPage(node: Element, { complements, related, ...props }: ProductRouteProps) {
  rootFor(node).render(<ProductPage {...props}>
    {complements.length > 0 && <section className="product-related">
      <div className="section-head"><h2>С этим товаром покупают</h2></div>
      <div className="category-links">{complements.map(({ href, label }) => (
        <a key={href} className="category-chip" href={href}>{label}</a>
      ))}</div>
    </section>}
    {related.length > 0 && <div className="product-related"><section>
      <div className="section-head"><h2>Похожие товары</h2><a className="section-link" href={props.category.href}><span>Смотреть все</span></a></div>
      <div className="product-row"><ProductCards cards={related} favorites={props.favorites} /></div>
    </section></div>}
  </ProductPage>);
}
