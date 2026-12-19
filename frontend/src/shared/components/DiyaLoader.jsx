import React, { useEffect, useState, useRef } from 'react';
import { useI18n } from '../../i18n/index.js';

const DIYA_RIM_DOTS = [
  [14, 46],
  [22, 52],
  [31, 56],
  [40, 57],
  [49, 56],
  [58, 52],
  [66, 46]
];

const MANDALA_OUTER_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const MANDALA_INNER_ANGLES = [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345];

/**
 * Ported from design 3's diya(s, d) JS helper in Loader Preview.html.
 */
function DiyaLamp({ size = 84, delay = 0 }) {
  const vars = { '--utsv-s': `${size}px`, '--utsv-d': `${delay}s` };
  return (
    <div className="utsv-diya" style={vars}>
      <div className="utsv-glow" style={vars} />
      <svg viewBox="0 0 80 70" style={{ '--utsv-s': `${size}px` }} aria-hidden="true">
        <ellipse cx="40" cy="67" rx="32" ry="3" fill="#000" opacity=".35" />
        <path
          className="utsv-sm"
          style={vars}
          d="M40 26C35 19 45 14 40 6C38 11 42 14 40 18"
          stroke="#fff"
          strokeWidth="1"
          fill="none"
          strokeLinecap="round"
        />
        <g className="utsv-ig" style={vars}>
          <g className="utsv-fl">
            <path d="M40 29C32 20 38 11 40 0C42 11 48 20 40 29Z" fill="url(#utsv-fg)" />
          </g>
        </g>
        <path d="M5 34C5 58 24 66 40 66C56 66 75 58 75 34Z" fill="url(#utsv-cu)" />
        <path
          d="M9 38C10 52 20 60 30 62"
          stroke="#fff"
          strokeOpacity=".3"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="40" cy="34" rx="35" ry="8" fill="#c9632a" stroke="#eba56b" strokeWidth="1" />
        <ellipse cx="40" cy="34.5" rx="29" ry="5.5" fill="#3a2410" />
        <ellipse cx="40" cy="35" rx="20" ry="3" fill="#6b4a1c" />
        <path d="M40 33L40 27" stroke="#2a1608" strokeWidth="2" strokeLinecap="round" />
        {DIYA_RIM_DOTS.map(([cx, cy], i) => (
          <circle
            key={i}
            className="utsv-tw"
            style={{ animationDelay: `${i * 0.25}s` }}
            cx={cx}
            cy={cy}
            r="1.5"
            fill="#ffd98a"
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * DiyaLoader
 * Inline full-screen blurred overlay using Design 3 ("Namaskaram hands only + lamps")
 * from Loader_Preview.html. Trigger and timing logic preserved identically.
 */
export default function DiyaLoader({
  isOpen = false,
  onComplete,
  caption,
  duration = 3200
}) {
  const { t } = useI18n();
  const [isRendered, setIsRendered] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const timersRef = useRef([]);

  const clearAllTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      if (isRendered && !isExiting) {
        setIsExiting(true);
        const exitTimer = setTimeout(() => {
          setIsRendered(false);
          setIsExiting(false);
        }, 600);
        timersRef.current.push(exitTimer);
      }
      return undefined;
    }

    clearAllTimers();
    setIsRendered(true);
    setIsExiting(false);

    const tFadeOut = setTimeout(() => {
      setIsExiting(true);
    }, duration);

    const tComplete = setTimeout(() => {
      setIsRendered(false);
      setIsExiting(false);
      if (onComplete) {
        onComplete();
      }
    }, duration + 600);

    timersRef.current.push(tFadeOut, tComplete);

    return () => clearAllTimers();
  }, [isOpen, duration, onComplete]);

  if (!isRendered) return null;

  return (
    <div
      className={`utsv-loader-overlay utsv-is-visible ${isExiting ? 'utsv-is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={t('common.loading')}
    >
      {/* Shared SVG gradient definitions (prefixed with utsv-) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="utsv-cu" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e98a45" />
            <stop offset=".55" stopColor="#b8531f" />
            <stop offset="1" stopColor="#7a3214" />
          </linearGradient>
          <radialGradient id="utsv-fg" cx=".5" cy=".7">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset=".5" stopColor="#ffb02e" />
            <stop offset="1" stopColor="#e8481c" />
          </radialGradient>
          <linearGradient id="utsv-sk" x1="0" x2="1">
            <stop offset="0" stopColor="#f4bd92" />
            <stop offset="1" stopColor="#e8a477" />
          </linearGradient>
          <linearGradient id="utsv-sv" x1="0" x2="1">
            <stop offset="0" stopColor="#e3e5ea" />
            <stop offset="1" stopColor="#9a9eaa" />
          </linearGradient>
        </defs>
      </svg>

      <div className="utsv-loader-content">
        <div className="utsv-row">
          <DiyaLamp size={84} delay={0.4} />

          <div className="utsv-hw">
            <div className="utsv-halo" />
            <svg viewBox="0 0 300 300" aria-label={t('loader.handsAria')}>
              <defs>
                <path id="utsv-pt" d="M0-138C18-118 18-92 0-72C-18-92-18-118 0-138Z" />
                <path id="utsv-pt2" d="M0-112C12-98 12-82 0-68C-12-82-12-98 0-112Z" />
              </defs>
              <g
                className="utsv-mand"
                fill="#f2d47a"
                fillOpacity=".12"
                stroke="#e8c860"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                {MANDALA_OUTER_ANGLES.map((angle) => (
                  <use
                    key={`o-${angle}`}
                    href="#utsv-pt"
                    transform={`translate(150 140) rotate(${angle})`}
                  />
                ))}
                <g strokeOpacity=".7">
                  {MANDALA_INNER_ANGLES.map((angle) => (
                    <use
                      key={`i-${angle}`}
                      href="#utsv-pt2"
                      transform={`translate(150 140) rotate(${angle})`}
                    />
                  ))}
                </g>
                <circle cx="150" cy="140" r="66" fill="#f2d47a" fillOpacity=".22" stroke="none" />
              </g>
              <g className="utsv-hp">
                <g id="utsv-hArm">
                  <g transform="translate(130 214) rotate(35)">
                    <rect x="-20" y="-24" width="40" height="114" rx="6" fill="#dd9565" />
                    <rect x="-21" y="26" width="42" height="26" rx="7" fill="#f4c430" />
                    <rect x="-21" y="30" width="42" height="4" fill="#fff" opacity=".25" />
                    <g fill="#b5382a" stroke="#7a1f16" strokeWidth=".8">
                      <circle cx="-16" cy="8" r="4.3" />
                      <circle cx="-8" cy="9" r="4.3" />
                      <circle cx="0" cy="9.5" r="4.3" />
                      <circle cx="8" cy="9" r="4.3" />
                      <circle cx="16" cy="8" r="4.3" />
                    </g>
                  </g>
                </g>
                <use href="#utsv-hArm" transform="translate(300,0) scale(-1,1)" />
                <g id="utsv-hand">
                  <path
                    d="M150 40C140 52 128 90 120 130C114 160 108 190 110 222L150 222Z"
                    fill="url(#utsv-sk)"
                    stroke="#c98558"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M148 50C138 82 128 120 124 160M146 64C132 100 121 140 119 180"
                    stroke="#d29a68"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  <rect x="124" y="104" width="26" height="8" rx="4" fill="#f4c430" />
                  <path
                    d="M126 150C120 170 116 190 114 214"
                    stroke="#f4c430"
                    strokeWidth="1"
                    fill="none"
                    strokeDasharray="3 3"
                  />
                </g>
                <use href="#utsv-hand" transform="translate(300,0) scale(-1,1)" />
                <path d="M150 42L150 222" stroke="#c98558" strokeWidth="1.5" />
              </g>
              <g fill="#ffd98a">
                <circle className="utsv-tw" cx="22" cy="60" r="3" />
                <circle className="utsv-tw" style={{ animationDelay: '.6s' }} cx="280" cy="50" r="3" />
                <circle className="utsv-tw" style={{ animationDelay: '1.1s' }} cx="30" cy="200" r="2.5" />
                <circle className="utsv-tw" style={{ animationDelay: '.3s' }} cx="274" cy="190" r="2.5" />
                <circle className="utsv-tw" style={{ animationDelay: '.9s' }} cx="150" cy="6" r="3" />
              </g>
            </svg>
          </div>

          <DiyaLamp size={84} delay={1.0} />
        </div>

        <div className="utsv-cap">
          {t('loader.namaskaram')}
          <span className="utsv-dots" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
          <small>{t('loader.caption')}</small>
        </div>

        {/* Screen reader only announcement */}
        <span
          className="sr-only"
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: '0',
            margin: '-1px',
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: '0'
          }}
        >
          {caption || t('loader.caption')}
        </span>
      </div>
    </div>
  );
}
