import { useState } from 'react';

export interface BannerSlide {
  key: string;
  label: string;
  title: string;
  eyebrow?: string;
  description?: string;
  benefits?: string;
  offer?: string;
  action: string;
  href: string;
}

function bannerImage(slide: BannerSlide) {
  return `media/banner-${slide.key}.webp`;
}

export function HomeBanner({ slides, catalogHref }: { slides: BannerSlide[]; catalogHref: string }) {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  return (
    <>
      <div className="hero-banner tw:flex tw:items-center" data-banner={slide.key}>
        <img id="hero-photo" width={1440} height={480} fetchPriority="high" src={bannerImage(slide)} alt="" />
        <div className="hero-copy">
          {slide.eyebrow && <a className="hero-eyebrow" id="hero-collection" href={slide.href}>{slide.eyebrow}</a>}
          <div className="hero-message tw:min-w-0" aria-live="polite">
            <h1 id="hero-title">{slide.title}</h1>
            {slide.description && <p id="hero-description">{slide.description}</p>}
            {slide.benefits && <p id="hero-benefits">{slide.benefits}</p>}
            {slide.offer && <p id="hero-offer">{slide.offer}</p>}
          </div>
          <a className="primary" id="hero-action" href={active === 0 ? catalogHref : slide.href}>{slide.action}</a>
        </div>
      </div>
      <div className="hero-options" aria-label="Выбрать предложение">
        {slides.map(({ key, label }, index) => (
          <button key={key} type="button" data-slide={index} aria-pressed={index === active} onClick={() => setActive(index)}>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

export function PromoBanners({ slides }: { slides: BannerSlide[] }) {
  return slides.map(slide => (
    <a key={slide.key} className="promo-banner" data-banner={slide.key} href={slide.href}>
      <img src={bannerImage(slide)} alt="" width={1440} height={480} loading="lazy" />
      <span className="promo-copy tw:min-w-0">
        <strong>{slide.title}</strong>
        <span>{slide.offer || slide.description}</span>
        <span className="promo-action">{slide.action}</span>
      </span>
    </a>
  ));
}
