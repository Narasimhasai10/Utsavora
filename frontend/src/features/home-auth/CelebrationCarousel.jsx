import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EVENT_TYPES } from '../dashboard-plan/events.js';
import { useI18n } from '../../i18n/index.js';

/**
 * Event popup image mapping (text lives in src/i18n/{en,te,hi}.js under eventPopup.*).
 * "And more" intentionally has no popup entry (opens login modal when centered & clicked).
 * Images reside in frontend/public/ (served directly at /<filename>).
 */
const EVENT_POPUP_IMAGES = {
  wedding: '/wedding.jpeg',
  babyshower: '/babyshower.jpeg',
  birthday: '/birthday.jpeg',
  reception: '/reception.jpeg',
  corporate: '/corporate.png.jpeg',
  educational: '/educational.jpeg',
  housewarming: '/housewarming.jpeg'
};

function getSignedOffset(index, activeIndex, total) {
  let offset = index - activeIndex;
  const half = Math.floor(total / 2);
  if (offset > half) offset -= total;
  if (offset < -half) offset += total;
  return offset;
}

export default function CelebrationCarousel({ onOpenAuth }) {
  const { t, tRaw } = useI18n();
  const total = EVENT_TYPES.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [popupEventId, setPopupEventId] = useState(null);
  const touchStartXRef = useRef(null);
  const touchEndXRef = useRef(null);
  const cardRefs = useRef([]);
  const closeBtnRef = useRef(null);
  const returnFocusIndexRef = useRef(null);

  const popupData = popupEventId && EVENT_POPUP_IMAGES[popupEventId]
    ? {
        image: EVENT_POPUP_IMAGES[popupEventId],
        title: t(`eventPopup.${popupEventId}.title`),
        alt: t(`eventPopup.${popupEventId}.alt`),
        lines: Array.isArray(tRaw(`eventPopup.${popupEventId}.lines`)) ? tRaw(`eventPopup.${popupEventId}.lines`) : []
      }
    : null;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const closePopup = useCallback((shouldRestoreFocus = true) => {
    const returnIdx = returnFocusIndexRef.current;
    setPopupEventId(null);
    if (shouldRestoreFocus && returnIdx !== null && cardRefs.current[returnIdx]) {
      requestAnimationFrame(() => {
        cardRefs.current[returnIdx]?.focus();
      });
    }
  }, []);

  // Scroll lock & Escape handling while popup is open
  useEffect(() => {
    if (!popupEventId) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePopup(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [popupEventId, closePopup]);

  const handleCardActivate = (evt, idx) => {
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      return;
    }

    if (evt.id === 'andmore') {
      if (onOpenAuth) onOpenAuth('login');
      return;
    }

    if (EVENT_POPUP_IMAGES[evt.id]) {
      returnFocusIndexRef.current = idx;
      setPopupEventId(evt.id);
    }
  };

  const handleCarouselKeyDown = (e) => {
    if (popupEventId) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchEndXRef.current = null;
  };

  const handleTouchMove = (e) => {
    touchEndXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) {
      touchStartXRef.current = null;
      return;
    }
    const deltaX = touchStartXRef.current - touchEndXRef.current;
    if (Math.abs(deltaX) > 40) {
      if (deltaX > 0) goNext();
      else goPrev();
    }
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  const handlePopupSignUp = () => {
    closePopup(false);
    if (onOpenAuth) onOpenAuth('signup');
  };

  return (
    <div
      className="celeb-carousel-wrap"
      onKeyDown={handleCarouselKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label={t('carousel.regionAria')}
    >
      <div className="celeb-carousel-stage-row">
        <button
          type="button"
          className="celeb-arrow-btn celeb-arrow-prev"
          onClick={goPrev}
          aria-label={t('carousel.prevAria')}
        >
          &#8249;
        </button>

        <div
          className="celeb-carousel-viewport"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {EVENT_TYPES.map((evt, idx) => {
            const offset = getSignedOffset(idx, activeIndex, total);
            const absOffset = Math.abs(offset);
            const isActive = offset === 0;
            const isYellow = evt.color === '#F2D14B';
            const localizedName = t(`events.${evt.id}.name`) || evt.name;
            const positionClass =
              offset === 0
                ? 'is-active'
                : offset === -1
                  ? 'is-prev-1'
                  : offset === 1
                    ? 'is-next-1'
                    : offset === -2
                      ? 'is-prev-2'
                      : offset === 2
                        ? 'is-next-2'
                        : 'is-hidden';

            const cardAriaLabel =
              evt.id === 'andmore'
                ? t('carousel.openLoginAria')
                : isActive
                  ? t('carousel.viewDetailsAria', { event: localizedName })
                  : t('carousel.showEventAria', { event: localizedName });

            return (
              <button
                type="button"
                key={evt.id}
                ref={(el) => { cardRefs.current[idx] = el; }}
                className={`celeb-card ${positionClass}`}
                onClick={() => handleCardActivate(evt, idx)}
                style={{ '--evt-color': evt.color }}
                aria-label={cardAriaLabel}
                aria-current={isActive ? 'true' : undefined}
                aria-hidden={absOffset > 2 ? true : undefined}
                tabIndex={absOffset > 2 ? -1 : 0}
              >
                <div
                  className="event-icon-box celeb-card-icon"
                  style={{
                    backgroundColor: evt.color,
                    color: isYellow ? '#3A0A1E' : '#FFFFFF'
                  }}
                  aria-hidden="true"
                >
                  <span className="event-emoji">{evt.emoji}</span>
                </div>
                <span className="event-name-text celeb-card-title">{localizedName}</span>
                {isActive && evt.id !== 'andmore' && (
                  <span className="celeb-card-hint">{t('carousel.tapToExplore')}</span>
                )}
                {isActive && evt.id === 'andmore' && (
                  <span className="celeb-card-hint">{t('carousel.tapToLogIn')}</span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="celeb-arrow-btn celeb-arrow-next"
          onClick={goNext}
          aria-label={t('carousel.nextAria')}
        >
          &#8250;
        </button>
      </div>

      {/* Pagination Dots */}
      <div className="celeb-dots" role="tablist" aria-label={t('carousel.dotsAria')}>
        {EVENT_TYPES.map((evt, idx) => (
          <button
            type="button"
            key={evt.id}
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={t('carousel.showEventAria', { event: t(`events.${evt.id}.name`) || evt.name })}
            className={`celeb-dot ${idx === activeIndex ? 'is-active' : ''}`}
            onClick={() => setActiveIndex(idx)}
          />
        ))}
      </div>

      {/* Event Detail Popup */}
      {popupData && (
        <div
          className="celeb-popup-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celeb-popup-heading"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closePopup(true);
            }
          }}
        >
          <div className="celeb-popup-panel">
            <button
              ref={closeBtnRef}
              type="button"
              className="celeb-popup-close"
              onClick={() => closePopup(true)}
              aria-label={t('carousel.closePopupAria')}
            >
              &times;
            </button>

            <div className="celeb-popup-image-wrap">
              <img
                src={popupData.image}
                alt={popupData.alt}
                className="celeb-popup-image"
              />
            </div>

            <h3 id="celeb-popup-heading" className="celeb-popup-heading">
              {popupData.title}
            </h3>

            <div className="celeb-popup-body">
              {popupData.lines.map((line, i) => (
                <p key={i} className="celeb-popup-line">
                  {line.bold ? (
                    <>
                      <strong>{line.text}</strong>
                      {line.suffix || ''}
                    </>
                  ) : line.italic ? (
                    <em>{line.text}</em>
                  ) : (
                    line.text
                  )}
                </p>
              ))}
            </div>

            <button
              type="button"
              className="cta celeb-popup-signup"
              onClick={handlePopupSignUp}
            >
              {t('common.signUp')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
