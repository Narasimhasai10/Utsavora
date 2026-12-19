import React, { useEffect } from 'react';
import { useI18n } from '../../i18n/index.js';

export default function TermsModal({ isOpen, onClose }) {
  const { t, tRaw } = useI18n();
  const termsItems = Array.isArray(tRaw('terms.items')) ? tRaw('terms.items') : [];
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 10000,
        backdropFilter: 'blur(4px)',
        padding: '16px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card terms-modal-card"
        style={{
          width: 'min(460px, 92vw)',
          maxHeight: '80vh',
          background: 'var(--card)',
          color: 'var(--text)',
          borderRadius: '24px',
          padding: '24px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.45)',
          border: '1.5px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          animation: 'popIn 0.3s cubic-bezier(0.2, 1.2, 0.4, 1)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid var(--line)', paddingBottom: '12px' }}>
          <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.3rem', margin: 0, color: 'var(--ink)' }}>
            {t('terms.title')}
          </h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label={t('common.closeDialog')}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.6rem',
              cursor: 'pointer',
              color: 'var(--muted)',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '8px', fontSize: '0.88rem', lineHeight: '1.6' }}>
          <ol style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '12px', margin: 0 }}>
            {termsItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
          <p style={{ marginTop: '18px', fontSize: '0.76rem', color: 'var(--muted)', fontStyle: 'italic', borderTop: '1px dashed var(--line)', paddingTop: '10px' }}>
            {t('terms.demoNote')}
          </p>
        </div>

        {/* Footer Action */}
        <div style={{ marginTop: '18px', paddingTop: '12px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="pill g"
            onClick={onClose}
            style={{ minHeight: '40px', padding: '8px 24px' }}
          >
            {t('terms.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
