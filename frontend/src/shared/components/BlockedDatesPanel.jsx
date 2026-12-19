import React, { useMemo, useState } from 'react';
import {
  useI18n,
  getTodayIST,
  getLocalizedMonthName,
  getLocalizedWeekdayNames,
  groupUpcomingBlockedDatesByMonth
} from '../../i18n/index.js';

/**
 * Displays vendor blocked dates (from today onwards in Asia/Kolkata) on a calendar
 * and as a grouped-by-month list. Never exposes blocking reasons.
 */
export default function BlockedDatesPanel({
  blockedDates = [],
  bookedDates = [],
  selectedDate = '',
  onSelectDate = null,
  selectable = false
}) {
  const { t, lang } = useI18n();
  const todayIST = getTodayIST();
  const [initY, initM] = todayIST.split('-').map(Number);

  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1); // 0-indexed

  const blockedSet = useMemo(
    () => new Set((blockedDates || []).map((d) => String(d).trim().slice(0, 10)).filter((d) => d >= todayIST)),
    [blockedDates, todayIST]
  );

  const bookedSet = useMemo(
    () => new Set((bookedDates || []).map((d) => String(d).trim().slice(0, 10)).filter((d) => d >= todayIST)),
    [bookedDates, todayIST]
  );

  const groupedUpcoming = useMemo(
    () => groupUpcomingBlockedDatesByMonth(blockedDates, lang),
    [blockedDates, lang]
  );

  const weekdays = useMemo(() => getLocalizedWeekdayNames(lang, 'short'), [lang]);
  const monthLabel = useMemo(() => getLocalizedMonthName(viewYear, viewMonth, lang), [viewYear, viewMonth, lang]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, ymd });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const canGoPrev = viewYear > initY || (viewYear === initY && viewMonth > initM - 1);

  return (
    <div style={{ marginTop: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={!canGoPrev}
          aria-label={t('blockedDates.prevMonth')}
          style={{
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            color: '#f8ebd8',
            borderRadius: '8px',
            padding: '4px 10px',
            cursor: canGoPrev ? 'pointer' : 'not-allowed',
            opacity: canGoPrev ? 1 : 0.4
          }}
        >
          ←
        </button>
        <strong style={{ color: '#f8ebd8', fontSize: '0.95rem' }}>{monthLabel}</strong>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label={t('blockedDates.nextMonth')}
          style={{
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            color: '#f8ebd8',
            borderRadius: '8px',
            padding: '4px 10px',
            cursor: 'pointer'
          }}
        >
          →
        </button>
      </div>

      {/* Weekday headers */}
      <div className="utsv-cal-grid" style={{ marginBottom: '6px' }}>
        {weekdays.map((wd, idx) => (
          <div key={idx} style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar days */}
      <div className="utsv-cal-grid">
        {calendarCells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isPast = cell.ymd < todayIST;
          const isBlocked = blockedSet.has(cell.ymd);
          const isBooked = bookedSet.has(cell.ymd);
          const isUnavailable = isBlocked || isBooked;
          const isSelected = selectedDate === cell.ymd;
          const cls = [
            'utsv-cal-day',
            isPast ? 'is-past' : '',
            isUnavailable ? 'is-blocked' : '',
            isSelected ? 'is-selected' : ''
          ].filter(Boolean).join(' ');

          return (
            <button
              key={cell.ymd}
              type="button"
              className={cls}
              disabled={isPast || isUnavailable || !selectable}
              aria-disabled={isPast || isUnavailable}
              aria-label={isUnavailable ? `${cell.ymd} - ${t('blockedDates.legendNotAvailable')}` : cell.ymd}
              title={isUnavailable ? t('blockedDates.legendNotAvailable') : cell.ymd}
              onClick={() => {
                if (!isPast && !isUnavailable && selectable && onSelectDate) {
                  onSelectDate(cell.ymd);
                }
              }}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="utsv-cal-legend">
        <span className="utsv-cal-legend-swatch" aria-hidden="true" />
        <span style={{ textDecoration: 'line-through' }}>{t('blockedDates.legendNotAvailable')}</span>
      </div>

      {/* Grouped-by-month upcoming blocked list */}
      <div style={{ marginTop: '14px', padding: '12px', background: 'var(--bg)', borderRadius: '10px', border: '1px solid var(--line)' }}>
        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#f8ebd8', marginBottom: '6px' }}>
          {t('blockedDates.upcomingHeading')}
        </div>
        {groupedUpcoming.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            {t('blockedDates.noneUpcoming')}
          </div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.84rem', color: '#ffb4a2', lineHeight: 1.6 }}>
            {groupedUpcoming.map((g) => (
              <li key={g.key}>
                <strong style={{ color: '#f8ebd8' }}>{g.label}:</strong> {g.days.join(', ')}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
