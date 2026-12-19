import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import en from './en.js';
import te from './te.js';
import hi from './hi.js';

export const LANG_STORAGE_KEY = 'utsavora_lang';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' }
];

const DICTIONARIES = { en, te, hi };

const FONT_LINKS = {
  te: {
    id: 'utsavora-font-te',
    href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;500;600;700&family=Noto+Serif+Telugu:wght@400;600&display=swap'
  },
  hi: {
    id: 'utsavora-font-hi',
    href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@400;600&display=swap'
  }
};

function getInitialLang() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'te' || saved === 'hi') {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur && Object.prototype.hasOwnProperty.call(cur, part)) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

function interpolate(str, vars) {
  if (typeof str !== 'string' || !vars) return str;
  return str.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function ensureGoogleFont(langCode) {
  if (typeof document === 'undefined') return;
  const spec = FONT_LINKS[langCode];
  if (!spec) return;
  if (document.getElementById(spec.id)) return;
  const link = document.createElement('link');
  link.id = spec.id;
  link.rel = 'stylesheet';
  link.href = spec.href;
  document.head.appendChild(link);
}

export function mapKnownBackendError(msg, t) {
  if (!msg || typeof msg !== 'string') return t('errors.generic');
  const m = msg.toLowerCase();
  if (m.includes('mobile number already exists')) return t('errors.phoneExists');
  if (m.includes('email address already exists')) return t('errors.emailExists');
  if (m.includes('username is already taken')) return t('errors.usernameExists');
  if (m.includes('temporarily locked')) return t('errors.accountLocked');
  if (m.includes('mobile number or password is incorrect')) return t('auth.errLoginFailed');
  if (m.includes('username or password is incorrect')) return t('auth.errVendorLoginFailed');
  if (m.includes('authentication token missing') || m.includes('session expired')) return t('errors.unauthorized');
  if (m.includes('access denied') || m.includes('insufficient permissions')) return t('errors.forbidden');
  if (m.includes('date is not available') || m.includes('blocked by vendor') || m.includes('date_blocked')) return t('errors.dateBlocked');
  if (m.includes('after your event is completed') || m.includes('only completed bookings can be reviewed')) return t('errors.reviewNotAllowed');
  if (m.includes('review already submitted')) return t('errors.reviewExists');
  if (m.includes('cancellation reason is required')) return t('errors.cancelReasonRequired');
  if (m.includes('failed to fetch') || m.includes('network')) return t('errors.networkError');
  return msg;
}

export const I18nContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (key, vars) => interpolate(getNestedValue(en, key) ?? '', vars),
  tRaw: (key) => getNestedValue(en, key),
  languages: SUPPORTED_LANGUAGES
});

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => getInitialLang());

  const setLang = useCallback((nextLang) => {
    const valid = nextLang === 'te' || nextLang === 'hi' ? nextLang : 'en';
    setLangState(valid);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LANG_STORAGE_KEY, valid);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const tRaw = useCallback(
    (key) => {
      const dict = DICTIONARIES[lang] || en;
      const val = getNestedValue(dict, key);
      if (val !== undefined) return val;
      return getNestedValue(en, key);
    },
    [lang]
  );

  const t = useCallback(
    (key, vars) => {
      const val = tRaw(key);
      if (typeof val === 'string') return interpolate(val, vars);
      return '';
    },
    [tRaw]
  );

  // Sync <html lang>, load fallback font when needed, update document.title & meta description
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      ensureGoogleFont(lang);
      const title = t('meta.title');
      if (title) document.title = title;
      const metaDesc = document.querySelector('meta[name="description"]');
      const desc = t('meta.description');
      if (metaDesc && desc) metaDesc.setAttribute('content', desc);
    }
  }, [lang, t]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      tRaw,
      languages: SUPPORTED_LANGUAGES
    }),
    [lang, setLang, t, tRaw]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export default I18nContext;
