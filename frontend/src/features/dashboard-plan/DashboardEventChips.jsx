import React from 'react';
import { getLuminance } from '../../shared/utils/contrastUtils.js';
import { useI18n } from '../../i18n/index.js';

export default function DashboardEventChips({
  events,
  selectedEventIndex,
  onSelectEvent
}) {
  const { t } = useI18n();
  return (
            <div className="chips" role="tablist" aria-label={t('dashboard.celebrationTypes')}>
              {events.map((ev, i) => {
                const isSelected = i === selectedEventIndex;
                const isEducational = ev.id === 'educational';
                const lum = getLuminance(ev.color);
                const activeTextColor = isEducational ? 'rgb(248, 235, 216)' : (lum > 0.35 ? '#3A0A1E' : '#FFFFFF');
                const chipTextColor = isSelected ? activeTextColor : '#F8EBD8';
    
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="chip"
                    data-event={ev.id}
                    style={{
                      '--c': ev.color,
                      '--chip-text': activeTextColor,
                      backgroundColor: isSelected ? ev.color : 'var(--card)',
                      borderColor: isSelected ? ev.color : 'var(--line)',
                      color: chipTextColor,
                      fontWeight: isSelected ? 700 : 500
                    }}
                    aria-pressed={isSelected}
                    onClick={() => onSelectEvent(i)}
                  >
                    <span>{ev.emoji}</span> {t(`events.${ev.id}.name`) || ev.name}
                  </button>
                );
              })}
            </div>
  );
}
