import { useState } from 'react';
import { getTranslation } from '../i18n';
import type { Language, ZooEvent, ZooEventCategory, ZooEventStatus } from '../models';
import { ResultLine, EmptyState, eventCategoryLabel, eventStatusLabel } from './shared';

export function EventGuide({
  events,
  search,
  language,
  onSelect,
}: {
  events: ZooEvent[];
  search: string;
  language: Language;
  onSelect: (event: ZooEvent) => void;
}) {
  const t = getTranslation(language);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [month, setMonth] = useState('');
  const [location, setLocation] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showPaused, setShowPaused] = useState(false);
  const [hasOfficialLink, setHasOfficialLink] = useState(false);
  const [hasCoordinate, setHasCoordinate] = useState(false);
  const months = [...new Set(events.map((event) => event.startDate?.slice(0, 7)).filter(Boolean))].sort() as string[];
  const locations = [...new Set(events.map((event) => event.locationName).filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b), 'zh-Hant'),
  ) as string[];
  const query = search.trim().toLocaleLowerCase();
  const filtered = events
    .filter((event) => {
      const searchable = [event.title, event.summary, event.brief, event.locationName, event.keywords.join(' ')];
      if (query && !searchable.some((value) => value?.toLocaleLowerCase().includes(query))) return false;
      if (category && event.eventCategory !== category) return false;
      if (status && event.eventStatus !== status) return false;
      if (month && event.startDate?.slice(0, 7) !== month) return false;
      if (location && event.locationName !== location) return false;
      if (dateFrom && (!event.endDate || event.endDate < dateFrom)) return false;
      if (dateTo && (!event.startDate || event.startDate > dateTo)) return false;
      if (!showPaused && event.eventStatus === 'cancelled_or_paused') return false;
      if (hasOfficialLink && !event.officialUrl) return false;
      if (hasCoordinate && event.coordinateStatus !== 'valid') return false;
      return true;
    })
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? '') || a.title.localeCompare(b.title, 'zh-Hant'));

  return (
    <>
      <header className="section-heading">
        <h2>{t.events}</h2>
        <p>{t.eventsSubtitle}</p>
      </header>
      <section className="filters">
        <div className="filter-grid event-filters">
          <label>{t.eventCategory}<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{t.all}</option>{['scheduled_course', 'keeper_talk', 'education_station', 'special_exhibition', 'paused_or_cancelled'].map((value) => <option key={value} value={value}>{eventCategoryLabel(value as ZooEventCategory, language)}</option>)}</select></label>
          <label>{t.eventStatus}<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">{t.all}</option>{['upcoming', 'ongoing', 'past', 'cancelled_or_paused', 'unknown'].map((value) => <option key={value} value={value}>{eventStatusLabel(value as ZooEventStatus, language)}</option>)}</select></label>
          <label>{t.month}<select value={month} onChange={(event) => setMonth(event.target.value)}><option value="">{t.all}</option>{months.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>{t.eventLocation}<select value={location} onChange={(event) => setLocation(event.target.value)}><option value="">{t.all}</option>{locations.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>{t.startDate}<input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
          <label>{t.endDate}<input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={showPaused} onChange={(event) => setShowPaused(event.target.checked)} />{t.showPausedOrCancelled}</label>
          <label><input type="checkbox" checked={hasOfficialLink} onChange={(event) => setHasOfficialLink(event.target.checked)} />{t.hasTopicPage}</label>
          <label><input type="checkbox" checked={hasCoordinate} onChange={(event) => setHasCoordinate(event.target.checked)} />{t.hasCoordinates}</label>
        </div>
      </section>
      <ResultLine count={filtered.length} language={language} />
      <p className="notice subtle">{t.zooEventNotice}</p>
      {filtered.length ? (
        <section className="event-list">
          {filtered.map((event) => (
            <article className={`event-row status-${event.eventStatus}`} key={event.id}>
              <div className="event-date">
                <strong>{event.startDate?.slice(8) ?? '--'}</strong>
                <span>{event.startDate?.slice(0, 7) ?? t.unknown}</span>
              </div>
              <div className="event-copy">
                <p className="eyebrow">{eventCategoryLabel(event.eventCategory, language)}</p>
                <h3>{event.title}</h3>
                <p>{[event.startDate, event.endDate, event.timeText, event.locationName].filter(Boolean).join(' · ')}</p>
                {event.brief && <p>{event.brief}</p>}
                <div className="tags"><span>{eventStatusLabel(event.eventStatus, language)}</span>{event.keywords.slice(0, 4).map((keyword) => <span key={keyword}>{keyword}</span>)}</div>
              </div>
              <button onClick={() => onSelect(event)}>{t.viewDetails}</button>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState language={language} />
      )}
    </>
  );
}

