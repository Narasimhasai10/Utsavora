import React, { useEffect, useState } from 'react';
import { api, isLive } from '../api/client.js';
import SafeImage from './SafeImage.jsx';
import { useI18n, translateCity, formatLocalizedDate } from '../../i18n/index.js';
import { formatINR } from '../../features/dashboard-plan/engine/planner.js';

/**
 * Unavoidable AI cancellation alert modal (Item 7).
 * Loads unread `ai_vendor_cancelled` notifications persisted in the DB for the logged-in user only.
 * Displays translated framing, the vendor's EXACT reason verbatim, and top 3 available alternatives.
 */
export default function AiCancellationAlertModal({ user, onViewVendor, onBrowseSearch }) {
  const { t, lang } = useI18n();
  const [alerts, setAlerts] = useState([]);
  const [dismissing, setDismissing] = useState(false);

  useEffect(() => {
    if (!user || user.role === 'vendor' || user.role === 'admin' || !isLive()) {
      setAlerts([]);
      return;
    }

    let cancelled = false;
    api.notifications.list()
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        const unreadCancel = rows
          .filter((n) => n.type === 'ai_vendor_cancelled' && !n.readAt)
          .map((n) => {
            try {
              const payload = JSON.parse(n.body);
              return { notificationId: n.id, ...payload };
            } catch {
              return null;
            }
          })
          .filter(Boolean);
        setAlerts(unreadCancel);
      })
      .catch(() => {
        // Silent in offline mode or when token is absent
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.phone]);

  if (alerts.length === 0) return null;

  const active = alerts[0];
  const relaxed = Array.isArray(active.relaxed) ? active.relaxed : [];
  const alternatives = Array.isArray(active.alternatives) ? active.alternatives : [];

  const relaxationText =
    relaxed.includes('budget') && relaxed.includes('capacity')
      ? t('aiCancel.relaxedBoth')
      : relaxed.includes('capacity')
        ? t('aiCancel.relaxedCapacity')
        : relaxed.includes('budget')
          ? t('aiCancel.relaxedBudget')
          : '';

  const markReadAndAdvance = async () => {
    setDismissing(true);
    try {
      await api.notifications.markRead(active.notificationId);
    } catch {
      // Ignore network error so user isn't permanently stuck
    } finally {
      setDismissing(false);
      setAlerts((prev) => prev.slice(1));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('aiCancel.title')}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1050,
        background: 'rgba(18, 6, 12, 0.82)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px'
      }}
    >
      <div
        className="panel"
        style={{
          width: 'min(620px, 94vw)',
          maxHeight: '88vh',
          overflowY: 'auto',
          background: '#2a141e',
          border: '1.5px solid var(--gold, #e8b84a)',
          borderRadius: '20px',
          padding: '24px',
          color: '#f8ebd8',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span
            style={{
              background: 'rgba(232, 184, 74, 0.16)',
              border: '1px solid var(--gold, #e8b84a)',
              color: '#ffe7b0',
              fontSize: '0.78rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '99px'
            }}
          >
            ✨ {t('aiCancel.badge')}
          </span>
          <button
            type="button"
            onClick={markReadAndAdvance}
            aria-label={t('common.close')}
            style={{ background: 'transparent', border: 0, color: '#c9b0b8', fontSize: '1.4rem', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        <h2 style={{ fontFamily: 'Yatra One, serif', fontSize: '1.45rem', color: '#f8ebd8', margin: '0 0 8px' }}>
          {t('aiCancel.title')}
        </h2>

        <p style={{ color: '#c9b0b8', fontSize: '0.94rem', lineHeight: 1.5, margin: '0 0 14px' }}>
          {t('aiCancel.apology', {
            code: active.bookingCode || '',
            branchName: active.branchName || '',
            date: formatLocalizedDate(active.eventDate, lang)
          })}
        </p>

        {/* Exact vendor reason (verbatim, untranslated) */}
        <div
          style={{
            background: 'rgba(181, 23, 59, 0.14)',
            border: '1px solid rgba(181, 23, 59, 0.45)',
            borderRadius: '12px',
            padding: '12px 14px',
            marginBottom: '18px'
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffb4a2', marginBottom: '4px' }}>
            {t('aiCancel.reasonHeading')}
          </div>
          <div style={{ color: '#f8ebd8', fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
            {active.reason}
          </div>
        </div>

        {/* Alternatives */}
        <h3 style={{ fontSize: '1.05rem', color: '#ffe7b0', margin: '0 0 8px' }}>
          {t('aiCancel.alternativesHeading')}
        </h3>

        {relaxationText && (
          <div style={{ fontSize: '0.82rem', color: '#c9b0b8', marginBottom: '10px', fontStyle: 'italic' }}>
            {relaxationText}
          </div>
        )}

        {alternatives.length === 0 ? (
          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--line)',
              borderRadius: '12px',
              padding: '16px',
              textAlign: 'center',
              marginBottom: '18px'
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: '4px' }}>{t('aiCancel.noAlternativesTitle')}</div>
            <div style={{ fontSize: '0.86rem', color: '#c9b0b8', marginBottom: '12px' }}>
              {t('aiCancel.noAlternativesSub')}
            </div>
            <button
              type="button"
              onClick={async () => {
                await markReadAndAdvance();
                if (onBrowseSearch) onBrowseSearch();
              }}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                border: 0,
                background: 'var(--gold, #e8b84a)',
                color: '#3a0a1e',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {t('aiCancel.browseSearch')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            {alternatives.map((alt) => (
              <div
                key={alt.id}
                style={{
                  background: '#1f0d16',
                  border: '1px solid var(--line)',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <div style={{ height: '110px', overflow: 'hidden', position: 'relative' }}>
                  <SafeImage
                    src={alt.image}
                    alt={alt.name}
                    kind={alt.kind === 'catering' ? 'caterer' : 'hall'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#f8ebd8', marginBottom: '2px' }}>
                    {alt.name}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#c9b0b8', marginBottom: '4px' }}>
                    {translateCity(alt.city, lang)} · ★ {alt.ratingAvg} ({t('aiCancel.reviewsCount', { count: alt.ratingCount || 0 })})
                  </div>
                  {alt.price > 0 && (
                    <div style={{ fontSize: '0.88rem', color: '#ffe7b0', fontWeight: 700, marginBottom: '8px' }}>
                      {formatINR(alt.price)}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await markReadAndAdvance();
                      if (onViewVendor) onViewVendor(alt);
                    }}
                    style={{
                      marginTop: 'auto',
                      width: '100%',
                      padding: '8px',
                      borderRadius: '8px',
                      border: 0,
                      background: 'var(--gold, #e8b84a)',
                      color: '#3a0a1e',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    {t('aiCancel.viewAndBook')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={dismissing}
          onClick={markReadAndAdvance}
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: '10px',
            border: '1px solid var(--line)',
            background: 'transparent',
            color: '#c9b0b8',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          {t('aiCancel.dismiss')}
        </button>
      </div>
    </div>
  );
}
