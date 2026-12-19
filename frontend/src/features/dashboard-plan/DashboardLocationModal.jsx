import React from 'react';
import { useI18n, translateCity, translateState } from '../../i18n/index.js';

export default function DashboardLocationModal({
  showLocationModal,
  onClose,
  tempState,
  setTempState,
  tempCity,
  setTempCity,
  availableCitiesForState,
  handleConfirmLocation,
  CITIES_BY_STATE
}) {
  const { t, lang } = useI18n();
  if (!showLocationModal) return null;

  return (
    <div className="md on" role="dialog" aria-modal="true" aria-label={t('dashboard.switchCityAria')}>
      <div className="mb">
        <button
          type="button"
          className="x"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          ×
        </button>
        <h3>{t('dashboard.chooseCity')}</h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '4px', marginBottom: '16px' }}>
          {t('dashboard.chooseCitySub')}
        </p>

        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '4px' }}>{t('dashboard.state')}</label>
          <select
            value={tempState}
            onChange={(e) => {
              const newState = e.target.value;
              setTempState(newState);
              const cities = CITIES_BY_STATE[newState] || [];
              if (cities.length > 0) setTempCity(cities[0]);
            }}
          >
            {Object.keys(CITIES_BY_STATE).map(st => (
              <option key={st} value={st}>{translateState(st, lang)}</option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '4px' }}>{t('dashboard.city')}</label>
          <select
            value={tempCity}
            onChange={(e) => setTempCity(e.target.value)}
          >
            {availableCitiesForState.map(c => (
              <option key={c} value={c}>{translateCity(c, lang)}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn"
          onClick={handleConfirmLocation}
        >
          {t('dashboard.showThisCity')}
        </button>
      </div>
    </div>
  );
}
