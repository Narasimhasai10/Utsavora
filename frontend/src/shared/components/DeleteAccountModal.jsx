import React, { useState, useEffect } from 'react';
import { useI18n } from '../../i18n/index.js';

export default function DeleteAccountModal({
  isOpen = false,
  accountType = 'user',
  accountLabel,
  onCancel,
  onConfirm
}) {
  const { t } = useI18n();
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setIsDeleting(false);
      setErrorMsg('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isDeleting && onCancel) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDeleting, onCancel]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setIsDeleting(true);
    setErrorMsg('');
    try {
      const res = await onConfirm();
      if (res && res.success === false) {
        setErrorMsg(res.error || t('deleteAccount.failed'));
        setIsDeleting(false);
      }
    } catch (err) {
      setErrorMsg(err?.message || t('deleteAccount.failed'));
      setIsDeleting(false);
    }
  };

  const titleText =
    accountLabel
      ? accountLabel === 'your vendor account'
        ? t('deleteAccount.titleVendor')
        : t('deleteAccount.titleUser')
      : accountType === 'vendor'
        ? t('deleteAccount.titleVendor')
        : t('deleteAccount.titleUser');

  return (
    <div
      className="modal-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting && onCancel) onCancel();
      }}
      style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: '440px',
          width: '92vw',
          background: '#2a141e',
          border: '1.5px solid rgba(181, 23, 59, 0.55)',
          color: '#f8ebd8'
        }}
      >
        <h2
          id="delete-account-title"
          style={{
            fontFamily: 'Yatra One, serif',
            fontSize: '1.45rem',
            color: '#f8ebd8',
            margin: '0 0 10px'
          }}
        >
          {titleText}
        </h2>

        <p
          id="delete-account-desc"
          style={{
            color: '#c9b0b8',
            fontSize: '0.95rem',
            lineHeight: 1.55,
            margin: '0 0 18px'
          }}
        >
          {t('deleteAccount.warning')}
        </p>

        {errorMsg && (
          <div
            role="alert"
            style={{
              background: 'rgba(181, 23, 59, 0.18)',
              border: '1px solid var(--rose, #B5173B)',
              color: '#f8ebd8',
              borderRadius: '10px',
              padding: '10px 12px',
              fontSize: '0.88rem',
              marginBottom: '16px'
            }}
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '11px 18px',
              borderRadius: '12px',
              border: '1.5px solid var(--line)',
              background: 'transparent',
              color: '#f8ebd8',
              fontWeight: 600,
              fontSize: '0.95rem',
              cursor: isDeleting ? 'not-allowed' : 'pointer'
            }}
          >
            {t('deleteAccount.cancel')}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleConfirm}
            style={{
              flex: 1,
              padding: '11px 18px',
              borderRadius: '12px',
              border: '1.5px solid var(--rose, #B5173B)',
              background: 'var(--rose, #B5173B)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: isDeleting ? 'not-allowed' : 'pointer',
              opacity: isDeleting ? 0.7 : 1
            }}
          >
            {isDeleting ? t('deleteAccount.deleting') : t('deleteAccount.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
