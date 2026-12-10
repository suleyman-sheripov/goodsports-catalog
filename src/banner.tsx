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
      <div className="hero-banner" data-banner={slide.key}>
        <img id="hero-photo" width={1440} height={480} fetchPriority="high" src={bannerImage(slide)} alt="" />
        {slides.map((campaign, index) => {
          const isActive = index === active;
          const Heading = isActive ? 'h1' : 'div';
          return (
            <div className="hero-copy" key={isActive ? 'active' : `inactive-${campaign.key}`} data-banner={campaign.key} inert={!isActive}>
              {campaign.eyebrow && <a className="hero-eyebrow" id={isActive ? 'hero-collection' : undefined} href={campaign.href}>{campaign.eyebrow}</a>}
              <div className="hero-message tw:min-w-0" aria-live={isActive ? 'polite' : undefined}>
                <Heading className="hero-title" id={isActive ? 'hero-title' : undefined}>{campaign.title}</Heading>
                {campaign.description && <p id={isActive ? 'hero-description' : undefined}>{campaign.description}</p>}
                {campaign.benefits && <p className="hero-benefits" id={isActive ? 'hero-benefits' : undefined}>{campaign.benefits}</p>}
                {campaign.offer && <p className="hero-offer" id={isActive ? 'hero-offer' : undefined}>{campaign.offer}</p>}
              </div>
              <a className="primary" id={isActive ? 'hero-action' : undefined} href={index === 0 ? catalogHref : campaign.href}>{campaign.action}</a>
            </div>
          );
        })}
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
