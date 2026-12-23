import { CartButton } from './basket';
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

export interface Product {
  sku: string;
  title: string;
  image: string;
  brand: string;
  url: string;
}

interface Favorites {
  has: (sku: string) => boolean;
  toggle: (sku: string) => void;
  subscribe: (listener: () => void) => () => void;
}

export interface ProductCardModel {
  badge?: string;
  fitLabel?: string;
  product: Product;
  href: string;
  price: string;
}

const icons = {
  'chevron-right': 'm9 5 7 7-7 7',
  heart: 'M20.8 8.6c0 3.9-8.8 9.4-8.8 9.4S3.2 12.5 3.2 8.6a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z',
  share: 'M12 16V3m-4 4 4-4 4 4M5 10v11h14V10',
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function FavoriteButton({ product, favorites, className }: { product: Product; favorites: Favorites; className: string }) {
  const saved = useSyncExternalStore(favorites.subscribe, () => favorites.has(product.sku));
  return (
    <button className={className} type="button" data-save={product.sku} aria-pressed={saved}
      aria-label={`Избранное: ${product.title}`} onClick={() => favorites.toggle(product.sku)}>
      <Icon name="heart" />
    </button>
  );
}

export function ProductCards({ cards, favorites }: { cards: ProductCardModel[]; favorites: Favorites }) {
  return cards.map(({ product, href, price, badge, fitLabel }) => (
    <article key={product.sku} className="card tw:min-w-0 tw:relative tw:flex tw:flex-col">
      <div className="card-media">
        <a className="card-image" href={href}>
          <img src={product.image} alt={product.title} loading="lazy" decoding="async" width={300} height={338} />
        </a>
        <FavoriteButton className="favorite" product={product} favorites={favorites} />
        <CartButton product={product}/>
      </div>
      <div className="card-body tw:flex tw:flex-1 tw:flex-col">
        {badge && <span className="card-badge" data-label={badge}>{badge}</span>}
        {price && <strong className="card-price">{price}</strong>}
        <a className="card-title" href={href}>
          {product.brand && <span className="card-brand">{product.brand} </span>}{product.title}
        </a>
        {fitLabel && <span className="card-fit">{fitLabel}</span>}
      </div>
    </article>
  ));
}

interface Link { label: string; href: string }
interface Variant extends Link { sku: string; color?: string; image?: string }

export interface ProductPageProps {
  product: Product;
  price: string;
  favorites: Favorites;
  category: Link;
  photos: string[];
  variants: Variant[];
  color?: string;
  swatch?: string;
  sizes?: { label: string; available: boolean }[];
  sizeGuide?: string;
  kidsHref?: string;
  specs: [string, string][];
  description?: string;
  reviews?: string;
  rating?: string;
  isNew: boolean;
  deliveryHref: string;
  warrantyHref: string;
  children?: ReactNode;
}

function PurchaseLink({ href }: { href: string }) {
  return <a className="primary product-cta" aria-label="Купить на GOODSPORTS.BY" href={href}>Купить</a>;
}

function ProductReceipt({ href }: { href: string }) {
  return (
    <div className="product-receipt">
      <div><strong>Самовывоз</strong><span>В магазине, доступна оплата при получении</span></div>
      <div><strong>Доставка по Беларуси</strong><span>Стоимость и сроки для вашего адреса</span></div>
      <div><strong>Рассрочка</strong><span>Доступность и условия оплаты</span></div>
      <a href={href}>Условия получения и оплаты</a>
    </div>
  );
}

export function ProductPage({ product, price, favorites, category, photos, variants, color, swatch, sizes, sizeGuide,
  kidsHref, specs, description, reviews, rating, isNew, deliveryHref, warrantyHref, children }: ProductPageProps) {
  const [activePhoto, setActivePhoto] = useState(0);
  const [size, setSize] = useState(() => {
    const selected = new URLSearchParams(location.search).get('size');
    return sizes?.find(option => option.available && option.label === selected)?.label || '';
  });
  const [status, setStatus] = useState('');
  const [detailTab, setDetailTab] = useState(() => reviews && location.hash === '#product-reviews' ? 'reviews' : 'specs');
  const detailTabs = [{
    id: 'specs', label: 'Характеристики', content: <dl>{specs.map(([name, value], index) => (
      <div key={`${name}-${index}`}><dt>{name}</dt><dd>{value}</dd></div>
    ))}</dl>,
  }];
  detailTabs.push({ id: 'delivery', label: 'Оплата и доставка', content: <ProductReceipt href={deliveryHref} /> });
  if (description) detailTabs.push({ id: 'description', label: 'Описание', content: <p>{description}</p> });
  detailTabs.push(
    { id: 'warranty', label: 'Гарантия и возврат', content: <p><a href={warrantyHref}>Условия гарантии и возврата</a></p> },
  );
  if (reviews) detailTabs.push({ id: 'reviews', label: reviews, content: <p><a href={`${product.url}#pdp-tab-reviews`}>Читать отзывы в магазине</a></p> });

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: product.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setStatus('Ссылка скопирована');
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) {
        setStatus('Ссылку можно скопировать из адресной строки.');
      }
    }
  }

  return (
    <div className="shell product-page">
      <div className="product-trail"><a aria-label="Назад" className="product-back" href={category.href} onClick={event => {
        if (!document.referrer || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const previous = new URL(document.referrer);
        if (previous.origin === location.origin && previous.pathname === location.pathname && history.length > 1 && !location.hash) {
          event.preventDefault();
          history.back();
        }
      }}><span aria-hidden="true">‹</span></a>
      <nav className="breadcrumb" aria-label="Навигационная цепочка">
        <a href="./">Главная</a><Icon name="chevron-right" /><a href={category.href}>{category.label}</a>
        <Icon name="chevron-right" /><span aria-current="page">{product.title}</span>
      </nav></div>
      <div className="product-layout">
        <div className="product-gallery tw:min-w-0">
          <div className="product-media tw:relative">
            <a className="product-photo" href={photos[activePhoto]} aria-label="Открыть фотографию товара">
              <img id="product-photo" src={activePhoto === 0 ? product.image : photos[activePhoto]} alt={product.title} fetchPriority="high" />
            </a>
            {isNew && <span className="product-tag">Новинка</span>}
            <FavoriteButton className="product-save" product={product} favorites={favorites} />
            <button type="button" className="product-share" data-share onClick={share} aria-label="Поделиться"><Icon name="share" /><span>Поделиться</span></button>
          </div>
          {photos.length > 1 && <div className="product-thumbs tw:flex tw:flex-wrap" aria-label="Фотографии товара">
            {photos.map((photo, index) => (
              <button key={photo} type="button" aria-label={`Фото ${index + 1}`} aria-pressed={index === activePhoto} onClick={() => setActivePhoto(index)}>
                <img src={index === 0 ? product.image : photo} alt="" loading="lazy" />
              </button>
            ))}
          </div>}
        </div>
        <div className="product-intro">
          {rating && <div className="product-rating">{reviews ? <a href="#product-information" onClick={() =>  { setDetailTab('reviews'); const row = document.querySelector<HTMLDetailsElement>('#product-reviews'); if (row) row.open = true; }}>
            <span aria-hidden="true">★</span> {rating} · {reviews}</a> : <span>Оценка {rating}</span>}</div>}
          <h1>{product.title}</h1><div className="product-meta"><strong>{product.brand}</strong><span>Арт. {product.sku}</span></div>
          <div className="product-price">{price}</div>
        </div>
        <div className="product-choices">
          {(color || variants.length > 0) && <div className="product-colors"><strong>Цвет{color ? ` · ${color}` : ''}</strong><div>
            {swatch && <span className="product-swatch selected" aria-label={color} style={{ '--swatch': swatch } as CSSProperties} />}
            {variants.map(({ sku, href, label, color: variantColor, image }) => variantColor ? (
              <a key={sku} className="product-swatch" aria-label={label} href={href} style={{ '--swatch': variantColor } as CSSProperties} />
            ) : (
              <a key={sku} className="product-variant" href={href} title={label}>{image ? <img src={image} alt={label} loading="lazy" /> : label}</a>
            ))}
          </div></div>}
          {sizes?.length ? <>
            <div className="product-size-head"><strong>Размер</strong>{sizeGuide && <a href={sizeGuide}>Таблица размеров</a>}</div>
            <div className="product-sizes" aria-label="Размеры">
              {sizes.map(({ label, available }) => (
                <button key={label} type="button" aria-pressed={label === size} disabled={!available} onClick={() => {
                  setSize(label);
                  setStatus(`Размер ${label} выбран для просмотра. Подтвердите его в магазине.`);
                }}>{label}</button>
              ))}
            </div>
          </> : <a className="product-size-link" href={product.url}>Проверить размеры и наличие</a>}
          {kidsHref && <a className="kids-version" href={kidsHref}>Детский вариант</a>}
          <div className="product-buy"><PurchaseLink href={product.url} /></div>
          <div className="product-status" role="status">{status}</div>
          <ProductReceipt href={deliveryHref} />
        </div>
      </div>
      <div id="product-information" /><div id="product-details" className="product-details">
        <div className="product-detail-tabs" role="tablist" aria-label="Информация о товаре" onKeyDown={event => {
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
          const index = buttons.findIndex(button => button === event.target);
          if (index < 0) return;
          const length = buttons.length;
          const positions: Partial<Record<string, number>> = { ArrowRight: (index + 1) % length, ArrowLeft: (index + length - 1) % length, Home: 0, End: length - 1 };
          const next = positions[event.key];
          if (next === undefined) return;
          event.preventDefault();
          setDetailTab(detailTabs[next].id);
          buttons[next].focus();
        }}>
          {detailTabs.map(({ id, label }) => <button key={id} type="button" role="tab" id={`product-tab-${id}`} aria-selected={detailTab === id}
            aria-controls={`product-${id}`} tabIndex={detailTab === id ? 0 : -1} onClick={() => setDetailTab(id)}>{label}</button>)}
        </div>
        {detailTabs.map(({ id, content }) => <div key={id} className="product-detail-panel" role="tabpanel" id={`product-${id}`}
          aria-labelledby={`product-tab-${id}`} hidden={detailTab !== id} tabIndex={0}>{content}</div>)}
      </div>
      {children}
      <div className="product-bottom"><strong>{price}</strong><PurchaseLink href={product.url} /></div>
    </div>
  );
}
