import { useEffect, useRef, useState, type CSSProperties } from 'react';

const slideDuration = 6500;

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
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const carousel = useRef<HTMLDivElement>(null);
  const slide = slides[active];
  const canRotate = slides.length > 1;
  const playing = canRotate && autoplay && visible && pageVisible && !hovered && !focused;

  useEffect(() => {
    const root = carousel.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.35), { threshold: 0.35 });
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => { if (motion.matches) setAutoplay(false); };
    const onVisibility = () => setPageVisible(!document.hidden);
    observer.observe(root);
    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const next = (active + 1) % slides.length;
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = bannerImage(slides[next]);
    const timer = window.setTimeout(() => setActive(next), slideDuration);
    return () => window.clearTimeout(timer);
  }, [active, playing, slides]);

  return (
    <div ref={carousel} className="hero-carousel" style={{ '--slide-duration': `${slideDuration}ms` } as CSSProperties}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div id="hero-banner" className="hero-banner" data-banner={slide.key}>
        <img key={slide.key} id="hero-photo" width={1440} height={480} fetchPriority={active === 0 ? 'high' : 'auto'} src={bannerImage(slide)} alt="" />
        {slides.map((campaign, index) => {
          const isActive = index === active;
          const Heading = isActive ? 'h1' : 'div';
          return (
            <div className="hero-copy" key={isActive ? 'active' : `inactive-${campaign.key}`} data-banner={campaign.key} inert={!isActive}>
              {campaign.eyebrow && <a className="hero-eyebrow" id={isActive ? 'hero-collection' : undefined} href={campaign.href}>{campaign.eyebrow}</a>}
              <div className="hero-message tw:min-w-0" aria-live={isActive ? (autoplay && !focused ? 'off' : 'polite') : undefined}>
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
      {canRotate && <div className="hero-controls">
        <div className="hero-options" role="group" aria-label="Выбрать предложение">
          {slides.map(({ key, label }, index) => (
            <button key={key} type="button" data-slide={index} aria-label={label} aria-controls="hero-banner" aria-pressed={index === active}
              onClick={() => setActive(index)}>
              <span className="hero-progress" aria-hidden="true">{playing && index === active && <span className="hero-progress-fill" />}</span>
            </button>
          ))}
        </div>
        <button type="button" className="hero-playback" aria-label={autoplay ? 'Приостановить автопоказ' : 'Включить автопоказ'}
          aria-controls="hero-banner" onClick={() => setAutoplay(value => !value)}>
          <span className={autoplay ? 'hero-pause-icon' : 'hero-play-icon'} aria-hidden="true" />
        </button>
      </div>}
    </div>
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
