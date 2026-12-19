import React, { useState, useRef, useEffect } from 'react';
import { useI18n } from '../../i18n/index.js';

export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, languages, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const optionRefs = useRef([]);

  const currentLangObj = languages.find((l) => l.code === lang) || languages[0];
  // Show ONLY the other two languages in the dropdown
  const otherLanguages = languages.filter((l) => l.code !== lang);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        btnRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % otherLanguages.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + otherLanguages.length) % otherLanguages.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const chosen = otherLanguages[focusedIndex];
        if (chosen && document.activeElement === optionRefs.current[focusedIndex]) {
          e.preventDefault();
          setLang(chosen.code);
          setOpen(false);
          btnRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, focusedIndex, otherLanguages, setLang]);

  useEffect(() => {
    if (open && optionRefs.current[focusedIndex]) {
      optionRefs.current[focusedIndex].focus();
    }
  }, [open, focusedIndex]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setFocusedIndex(0);
      return next;
    });
  };

  const handleSelect = (code) => {
    setLang(code);
    setOpen(false);
    btnRef.current?.focus();
  };

  return (
    <div ref={wrapRef} className={`lang-switcher-wrap ${className}`}>
      <button
        ref={btnRef}
        type="button"
        className="pill lang-switcher-btn"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('lang.switcherLabel')}
      >
        <span aria-hidden="true">🌐</span>
        <span className="lang-switcher-label">{currentLangObj.nativeName}</span>
        <span className="lang-switcher-caret" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('lang.menuLabel')}
          className="lang-switcher-menu"
        >
          {otherLanguages.map((item, idx) => (
            <button
              key={item.code}
              ref={(el) => { optionRefs.current[idx] = el; }}
              type="button"
              role="menuitem"
              className={`lang-switcher-option ${focusedIndex === idx ? 'is-focused' : ''}`}
              onClick={() => handleSelect(item.code)}
              onMouseEnter={() => setFocusedIndex(idx)}
            >
              {item.nativeName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
