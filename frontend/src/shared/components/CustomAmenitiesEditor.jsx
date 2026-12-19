import React, { useState } from 'react';
import { useI18n } from '../../i18n/index.js';

const MAX_CUSTOM = 20;
const MIN_LEN = 2;
const MAX_LEN = 40;

function stripHtml(raw) {
  return String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Custom amenities input + removable chips beside the fixed options.
 * Matches existing vendor portal form styling.
 */
export default function CustomAmenitiesEditor({
  fixedAmenities = [],
  amenities = [],
  onChange
}) {
  const { t } = useI18n();
  const [inputVal, setInputVal] = useState('');
  const [error, setError] = useState('');

  const fixedSetLower = new Set(fixedAmenities.map((a) => String(a).toLowerCase()));
  const customAmenities = (amenities || []).filter((a) => !fixedSetLower.has(String(a).toLowerCase()));

  const handleAdd = () => {
    const cleaned = stripHtml(inputVal);
    if (cleaned.length < MIN_LEN || cleaned.length > MAX_LEN) {
      setError(t('amenities.errLength'));
      return;
    }
    const lower = cleaned.toLowerCase();
    const existsInFixed = fixedSetLower.has(lower);
    const existsInCurrent = (amenities || []).some((a) => String(a).trim().toLowerCase() === lower);
    if (existsInFixed || existsInCurrent) {
      setError(t('amenities.errDuplicate'));
      return;
    }
    if (customAmenities.length >= MAX_CUSTOM) {
      setError(t('amenities.errLimit'));
      return;
    }

    onChange([...(amenities || []), cleaned]);
    setInputVal('');
    setError('');
  };

  const handleRemove = (target) => {
    onChange((amenities || []).filter((a) => a !== target));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div style={{ marginTop: '12px' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={handleKeyDown}
          maxLength={MAX_LEN}
          placeholder={t('amenities.addPlaceholder')}
          aria-label={t('amenities.addPlaceholder')}
          style={{
            flex: '1 1 200px',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid var(--line)',
            background: 'var(--bg)',
            color: 'var(--text)',
            fontSize: '0.88rem'
          }}
        />
        <button
          type="button"
          onClick={handleAdd}
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1.5px solid var(--gold)',
            background: 'transparent',
            color: '#f8ebd8',
            fontWeight: 600,
            fontSize: '0.88rem',
            cursor: 'pointer'
          }}
        >
          + {t('amenities.addButton')}
        </button>
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '4px' }}>
        {t('amenities.helper')}
      </div>
      {error && (
        <div role="alert" style={{ color: 'var(--rose)', fontSize: '0.8rem', marginTop: '4px' }}>
          {error}
        </div>
      )}

      {customAmenities.length > 0 && (
        <div style={{ marginTop: '10px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: '6px' }}>
            {t('amenities.customLabel')} ({customAmenities.length}/{MAX_CUSTOM})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {customAmenities.map((item) => (
              <span
                key={item}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 10px',
                  borderRadius: '99px',
                  border: '1px solid var(--gold)',
                  background: 'rgba(232, 184, 74, 0.14)',
                  color: '#ffe7b0',
                  fontSize: '0.82rem',
                  fontWeight: 600
                }}
              >
                {item}
                <button
                  type="button"
                  onClick={() => handleRemove(item)}
                  aria-label={t('amenities.removeAria', { name: item })}
                  style={{
                    background: 'transparent',
                    border: 0,
                    color: '#ffb4a2',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    lineHeight: 1,
                    padding: 0
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
