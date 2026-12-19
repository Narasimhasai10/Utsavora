import React, { useState, useEffect } from 'react';
import Confetti from '../../shared/components/Confetti.jsx';
import LocationPopover from '../../shared/components/LocationPopover.jsx';
import LanguageSwitcher from '../../shared/components/LanguageSwitcher.jsx';
import CelebrationCarousel from './CelebrationCarousel.jsx';
import { EVENT_TYPES } from '../dashboard-plan/events.js';
import { useI18n } from '../../i18n/index.js';

// Sample Hall Cards shown when Section F unlocks upon login
const UNLOCKED_HALLS = [
  {
    id: 1,
    name: 'Shree Shubham Mandapam',
    city: 'Bengaluru',
    rating: '4.9',
    reviews: '128 reviews',
    price: '₹1,40,000 / day',
    tag: 'Grand AC Hall',
    gradient: 'linear-gradient(135deg, #6B1230, #E8B84A)'
  },
  {
    id: 2,
    name: 'Royal Palace Convention Center',
    city: 'Hyderabad',
    rating: '4.8',
    reviews: '94 reviews',
    price: '₹2,10,000 / day',
    tag: 'Lawn + Banquet',
    gradient: 'linear-gradient(135deg, #2F7D5B, #E8B84A)'
  },
  {
    id: 3,
    name: 'Vrindavan Grand Mandapam',
    city: 'Chennai',
    rating: '4.9',
    reviews: '165 reviews',
    price: '₹1,80,000 / day',
    tag: 'Traditional Decor',
    gradient: 'linear-gradient(135deg, #B5173B, #3A0A1E)'
  },
  {
    id: 4,
    name: 'Mayura Banquet & Lawns',
    city: 'Pune',
    rating: '4.7',
    reviews: '82 reviews',
    price: '₹95,000 / day',
    tag: 'Catering Included',
    gradient: 'linear-gradient(135deg, #6B1230, #FF5C8A)'
  }
];

export default function HomePage({
  user,
  onLogout,
  onOpenAuth,
  onStartPlan,
  onUpdateUserLocation
}) {
  const { t } = useI18n();
  // Hero rotating events (7 actual events, excluding 'And more')
  const HERO_EVENTS = EVENT_TYPES.filter(e => e.heroRotate !== false);

  const [eventIndex, setEventIndex] = useState(0);
  const [animatingWord, setAnimatingWord] = useState(false);

  const currentEvent = HERO_EVENTS[eventIndex] || HERO_EVENTS[0];

  // Dynamic segments derived from currentEvent default split with ±4 random variation
  const [segments, setSegments] = useState(() => ({
    catering: currentEvent.split.catering,
    hall: currentEvent.split.hall,
    decor: currentEvent.split.decor,
    extras: currentEvent.split.extras
  }));

  // Set CSS variable --acc on the root document to sync with the current event
  useEffect(() => {
    document.documentElement.style.setProperty('--acc', currentEvent.color);
  }, [currentEvent]);

  // 3-second cycle for hero event type, rotating word, budget, and bar segments
  useEffect(() => {
    const timer = setInterval(() => {
      setAnimatingWord(true);

      setTimeout(() => {
        setEventIndex((prev) => {
          const nextIndex = (prev + 1) % HERO_EVENTS.length;
          const nextEvent = HERO_EVENTS[nextIndex];

          // Vary segments around event's base split by ±2 to ±4, keeping sum at 100
          const d1 = Math.floor(Math.random() * 7) - 3;
          const d2 = Math.floor(Math.random() * 5) - 2;
          const d3 = Math.floor(Math.random() * 5) - 2;

          const c = Math.max(15, nextEvent.split.catering + d1);
          const h = Math.max(15, nextEvent.split.hall + d2);
          const d = Math.max(8, nextEvent.split.decor + d3);
          const e = 100 - (c + h + d);

          setSegments({ catering: c, hall: h, decor: d, extras: Math.max(5, e) });
          return nextIndex;
        });

        setAnimatingWord(false);
      }, 250);
    }, 3000);

    return () => clearInterval(timer);
  }, [HERO_EVENTS]);

  // Smooth scroll helper
  const scrollToSection = (e, id) => {
    e.preventDefault();
    const el = document.querySelector(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : 'User';
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'V';

  return (
    <div className="vedika-app-container">
      {/* =====================================================================
          PART 2 - A) STICKY HEADER
          ===================================================================== */}
      <header className="vedika-sticky-header">
        {/* Left: Logo */}
        <a href="#top" className="vedika-header-logo" aria-label={t('nav.homeAria')}>
          <span className="vedika-logo-circle" aria-hidden="true" />
          <span className="vedika-logo-title">Utsavora</span>
        </a>

        {/* Centre Nav (hidden below 820px) */}
        <nav className="vedika-header-nav" aria-label={t('nav.mainNavAria')}>
          <a href="#types" onClick={(e) => scrollToSection(e, '#types')}>{t('nav.events')}</a>
          <a href="#how" onClick={(e) => scrollToSection(e, '#how')}>{t('nav.howItWorks')}</a>
          <a href="#why" onClick={(e) => scrollToSection(e, '#why')}>{t('nav.whyUtsavora')}</a>
          <a href="#love" onClick={(e) => scrollToSection(e, '#love')}>{t('nav.reviews')}</a>
        </nav>

        {/* Right: Auth Controls */}
        <div className="vedika-header-actions">
          <LanguageSwitcher />
          {user ? (
            <div className="user-profile-bar">
              <span className="user-avatar-pill" title={user.name}>
                <span className="user-initial">{initial}</span>
                <span className="user-greeting">Hi, {firstName}</span>
              </span>
              <LocationPopover
                user={user}
                onUpdateLocation={onUpdateUserLocation}
              />
              <button
                type="button"
                className="pill g"
                onClick={() => onStartPlan && onStartPlan('wedding')}
              >
                {t('nav.planAnEvent')}
              </button>
              <button
                type="button"
                className="pill"
                onClick={onLogout}
                aria-label={t('nav.logOutAria')}
              >
                {t('common.logOut')}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="pill"
                onClick={() => onOpenAuth('login')}
              >
                {t('common.logIn')}
              </button>
              <button
                type="button"
                className="pill g"
                onClick={() => onOpenAuth('signup')}
              >
                {t('common.signUpFree')}
              </button>
            </>
          )}
        </div>
      </header>

      {/* =====================================================================
          PART 2 - B) HERO SECTION
          ===================================================================== */}
      <section className="vedika-hero-section" id="top">
        {/* 14 floating confetti pieces */}
        <Confetti count={14} />

        <div className="hero-container">
          {/* HERO LEFT */}
          <div className="hero-left">
            <h1 className="hero-h1">
              {t('hero.headingStart')}
              <span className="rotating-word-viewport" aria-live="polite">
                <span
                  className={`rotating-word ${animatingWord ? 'sliding-up' : ''}`}
                  style={{ color: currentEvent.color }}
                >
                  {t(`events.${currentEvent.id}.word`) || currentEvent.word}
                </span>
              </span>
              {t('hero.headingEnd')}
            </h1>

            <p className="hero-lead">
              {t('hero.lead')}
            </p>

            <div className="hero-cta-row">
              <button
                type="button"
                className="cta"
                onClick={() => onStartPlan ? onStartPlan(currentEvent.id) : onOpenAuth('signup')}
              >
                {t('hero.startPlanning')}
              </button>
              <a
                href="#how"
                className="cta ghost how-it-works-btn"
                onClick={(e) => scrollToSection(e, '#how')}
              >
                {t('hero.howItWorks')}
              </a>
            </div>

            {/* Stats row: 3 items */}
            <div className="hero-stats-row">
              <div className="hero-stat-col">
                <strong className="stat-number">{t('common.allStates')}</strong>
                <span className="stat-label">{t('common.andCities')}</span>
              </div>
              <div className="hero-stat-col">
                <strong className="stat-number">{t('common.rated')}</strong>
                <span className="stat-label">{t('common.andPriced')}</span>
              </div>
              <div className="hero-stat-col">
                <strong className="stat-number">{t('common.oneApp')}</strong>
                <span className="stat-label">{t('common.forEverything')}</span>
              </div>
            </div>
          </div>

          {/* HERO RIGHT: Stage (440px tall, max-width 480px) */}
          <div className="hero-stage-wrap">
            {/* 4 Floating Gold Chips bobbing up/down 14px with slight rotation */}
            <div className="floating-chip chip-top-left" aria-hidden="true">
              🏛 {t('common.hall')}
            </div>
            <div className="floating-chip chip-top-right" aria-hidden="true">
              🍽 {t('common.catering')}
            </div>
            <div className="floating-chip chip-bottom-left" aria-hidden="true">
              🎶 {t('common.band')}
            </div>
            <div className="floating-chip chip-bottom-right" aria-hidden="true">
              💌 {t('common.cards')}
            </div>

            {/* Main Stage Card */}
            <div className="stage-main-card">
              <div className="stage-card-header">
                <h3 className="stage-card-title">{t('hero.planCardTitle', { event: t(`events.${currentEvent.id}.name`) || currentEvent.name })}</h3>
                <span className="stage-card-sub">{t('hero.planCardSub')}</span>
              </div>

              {/* Big Budget Number in Yatra One */}
              <div
                className="stage-budget-number"
                style={{ color: currentEvent.color }}
              >
                {t(`events.${currentEvent.id}.budget`) || currentEvent.budget}
              </div>

              {/* 34px-high segmented bar */}
              <div
                className="stage-segmented-bar"
                key={eventIndex}
                role="img"
                aria-label={t('hero.budgetSplitAria', {
                  catering: segments.catering,
                  hall: segments.hall,
                  decor: segments.decor,
                  extras: segments.extras
                })}
              >
                <div
                  className="bar-segment seg-catering"
                  style={{ width: `${segments.catering}%` }}
                >
                  <span>{segments.catering}%</span>
                </div>
                <div
                  className="bar-segment seg-hall"
                  style={{ width: `${segments.hall}%` }}
                >
                  <span>{segments.hall}%</span>
                </div>
                <div
                  className="bar-segment seg-decor"
                  style={{ width: `${segments.decor}%` }}
                >
                  <span>{segments.decor}%</span>
                </div>
                <div
                  className="bar-segment seg-extras"
                  style={{ width: `${segments.extras}%` }}
                >
                  <span>{segments.extras}%</span>
                </div>
              </div>

              {/* 2-Column Legend */}
              <div className="stage-legend-grid" aria-hidden="true">
                <div className="legend-item">
                  <span className="legend-dot dot-catering" />
                  <span className="legend-name">{t('common.catering')}</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-hall" />
                  <span className="legend-name">{t('common.hall')}</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-decor" />
                  <span className="legend-name">{t('common.decor')}</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-extras" />
                  <span className="legend-name">{t('common.extras')}</span>
                </div>
              </div>

              {/* Green Tint Box at bottom */}
              <div className="stage-ai-pill">
                {t('hero.aiMatchPill')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 2 - C) EVENTS SECTION (id="types", centred)
          ===================================================================== */}
      <section className="vedika-section centred-section" id="types">
        <h2>{t('carousel.heading')}</h2>
        <p className="sub">
          {t('carousel.subtitle')}
        </p>

        <CelebrationCarousel onOpenAuth={onOpenAuth} />
      </section>

      {/* =====================================================================
          PART 2 - D) HOW IT WORKS (id="how", centred)
          ===================================================================== */}
      <section className="vedika-section centred-section" id="how">
        <h2>{t('how.heading')}</h2>
        <p className="sub">
          {t('how.subtitle')}
        </p>

        <div className="how-steps-grid">
          <div className="step-card">
            <span className="step-number">1</span>
            <h3>{t('how.s1Title')}</h3>
            <p>{t('how.s1Desc')}</p>
          </div>

          <div className="step-card">
            <span className="step-number">2</span>
            <h3>{t('how.s2Title')}</h3>
            <p>{t('how.s2Desc')}</p>
          </div>

          <div className="step-card">
            <span className="step-number">3</span>
            <h3>{t('how.s3Title')}</h3>
            <p>{t('how.s3Desc')}</p>
          </div>

          <div className="step-card">
            <span className="step-number">4</span>
            <h3>{t('how.s4Title')}</h3>
            <p>{t('how.s4Desc')}</p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 2 - E) WHY UTSAVORA (id="why")
          ===================================================================== */}
      <section className="vedika-section centred-section" id="why">
        <h2>{t('why.heading')}</h2>
        <p className="sub">
          {t('why.subtitle')}
        </p>

        <div className="bento-grid">
          {/* Tile b1: spans 2 cols, background var(--rose) */}
          <div className="bento-tile b1-tile">
            <div className="bento-emoji" aria-hidden="true">🤖</div>
            <div className="bento-text">
              <h3>{t('why.b1Title')}</h3>
              <p>{t('why.b1Desc')}</p>
            </div>
          </div>

          {/* Tile b2: var(--leaf) */}
          <div className="bento-tile b2-tile">
            <div className="bento-emoji" aria-hidden="true">⭐</div>
            <div className="bento-text">
              <h3>{t('why.b2Title')}</h3>
              <p>{t('why.b2Desc')}</p>
            </div>
          </div>

          {/* Tile b3: var(--gold), dark text #3A0A1E */}
          <div className="bento-tile b3-tile">
            <div className="bento-emoji" aria-hidden="true">📞</div>
            <div className="bento-text">
              <h3>{t('why.b3Title')}</h3>
              <p>{t('why.b3Desc')}</p>
            </div>
          </div>

          {/* Tile b4: var(--ink) */}
          <div className="bento-tile b4-tile">
            <div className="bento-emoji" aria-hidden="true">🎨</div>
            <div className="bento-text">
              <h3>{t('why.b4Title')}</h3>
              <p>{t('why.b4Desc')}</p>
            </div>
          </div>

          {/* Tile b5: var(--ink2) */}
          <div className="bento-tile b5-tile">
            <div className="bento-emoji" aria-hidden="true">🥁</div>
            <div className="bento-text">
              <h3>{t('why.b5Title')}</h3>
              <p>{t('why.b5Desc')}</p>
            </div>
          </div>

          {/* Tile b6: spans 2 cols, linear-gradient 135deg var(--ink2) to var(--rose) */}
          <div className="bento-tile b6-tile">
            <div className="bento-emoji" aria-hidden="true">💌</div>
            <div className="bento-text">
              <h3>{t('why.b6Title')}</h3>
              <p>{t('why.b6Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 2 - F) LOCKED PREVIEW
          ===================================================================== */}
      <section className="vedika-section centred-section" id="locked-preview">
        <h2>{t('locked.heading')}</h2>
        <p className="sub">
          {t('locked.subtitle')}
        </p>

        <div className="locked-card-container">
          {!user ? (
            /* Logged out: 4 blurred placeholders + veil */
            <>
              <div className="blurred-tiles-grid" aria-hidden="true">
                <div className="blur-tile tile-grad-1">
                  <span className="blur-title">{t('locked.tile1')}</span>
                </div>
                <div className="blur-tile tile-grad-2">
                  <span className="blur-title">{t('locked.tile2')}</span>
                </div>
                <div className="blur-tile tile-grad-3">
                  <span className="blur-title">{t('locked.tile3')}</span>
                </div>
                <div className="blur-tile tile-grad-4">
                  <span className="blur-title">{t('locked.tile4')}</span>
                </div>
              </div>

              {/* Veil on top */}
              <div className="locked-veil">
                <div className="bobbing-lock" aria-hidden="true">🔒</div>
                <h3>{t('locked.veilTitle')}</h3>
                <p>{t('locked.veilDesc')}</p>
                <button
                  type="button"
                  className="btn-dark-unlock"
                  onClick={() => onOpenAuth('signup')}
                >
                  {t('locked.createAccount')}
                </button>
              </div>
            </>
          ) : (
            /* Logged in: UNLOCKED Real Sample Hall Cards (user's city first) */
            <div className="unlocked-halls-grid">
              {(() => {
                const userCity = (user?.city || user?.location?.city || '').toLowerCase();
                const sorted = [...UNLOCKED_HALLS].sort((a, b) => {
                  const matchA = a.city.toLowerCase() === userCity;
                  const matchB = b.city.toLowerCase() === userCity;
                  if (matchA && !matchB) return -1;
                  if (!matchA && matchB) return 1;
                  return 0;
                });
                return sorted.map((hall) => (
                  <div key={hall.id} className="hall-card">
                    <div className="hall-card-img" style={{ background: hall.gradient }}>
                      <span className="hall-tag">{hall.tag}</span>
                    </div>
                    <div className="hall-card-body">
                      <h4>{hall.name}</h4>
                      <p className="hall-city">📍 {hall.city}</p>
                      <div className="hall-meta-row">
                        <span className="hall-rating">⭐ {hall.rating}</span>
                        <span className="hall-price">{hall.price}</span>
                      </div>
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          PART 2 - G) REVIEWS (id="love", centred)
          ===================================================================== */}
      <section className="vedika-section centred-section" id="love">
        <h2>{t('reviews.heading')}</h2>
        <p className="sub">
          {t('reviews.subtitle')}
        </p>

        <div className="reviews-grid">
          {/* Review 1 */}
          <div className="review-card">
            <p className="review-quote">
              {t('reviews.q1')}
            </p>
            <div className="review-author-row">
              <div className="avatar-circle" style={{ backgroundColor: '#B5173B' }}>
                R
              </div>
              <span className="author-name">{t('reviews.a1')}</span>
            </div>
          </div>

          {/* Review 2 */}
          <div className="review-card">
            <p className="review-quote">
              {t('reviews.q2')}
            </p>
            <div className="review-author-row">
              <div className="avatar-circle" style={{ backgroundColor: '#2F7D5B' }}>
                L
              </div>
              <span className="author-name">{t('reviews.a2')}</span>
            </div>
          </div>

          {/* Review 3 */}
          <div className="review-card">
            <p className="review-quote">
              {t('reviews.q3')}
            </p>
            <div className="review-author-row">
              <div className="avatar-circle" style={{ backgroundColor: '#6B1230' }}>
                S
              </div>
              <span className="author-name">{t('reviews.a3')}</span>
            </div>
          </div>

          {/* Review 4: Educational Added */}
          <div className="review-card">
            <p className="review-quote">
              {t('reviews.q4')}
            </p>
            <div className="review-author-row">
              <div className="avatar-circle" style={{ backgroundColor: '#2F7D5B' }}>
                P
              </div>
              <span className="author-name">{t('reviews.a4')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 2 - H) CTA BAND
          ===================================================================== */}
      <section className="cta-band-wrapper">
        <div className="cta-band-box">
          <h2>{t('ctaBand.heading')}</h2>
          <p>{t('ctaBand.subtitle')}</p>
          <button
            type="button"
            className="cta"
            onClick={() => onStartPlan ? onStartPlan('wedding') : onOpenAuth('signup')}
          >
            {t('ctaBand.button')}
          </button>
        </div>
      </section>

      {/* =====================================================================
          PART 2 - I) FOOTER
          ===================================================================== */}
      <footer className="vedika-home-footer">
        <p>
          {t('footer.copyright', { year: new Date().getFullYear() })}
        </p>
      </footer>
    </div>
  );
}
